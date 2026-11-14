// Konfigurasi Spreadsheet
const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
const SHEET_NAME = 'Tamu';
const UCAPAN_SHEET_NAME = 'Ucapan';

/**
 * Fungsi pembantu untuk mendapatkan sheet aktif.
 * Jika tidak ada, maka akan membuat sheet baru beserta header-nya.
 */
function getSheet() {
  let ss;
  try {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (e) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  
  if (!ss) {
    throw new Error('Spreadsheet tidak ditemukan. Periksa SPREADSHEET_ID.');
  }

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  setupSheetHeaders(sheet);
  return sheet;
}

/**
 * Fungsi pembantu untuk mendapatkan sheet ucapan.
 * Disimpan di spreadsheet yang sama dengan daftar tamu.
 */
function getUcapanSheet() {
  let ss;
  try {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (e) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  
  if (!ss) {
    throw new Error('Spreadsheet tidak ditemukan. Periksa SPREADSHEET_ID.');
  }

  let sheet = ss.getSheetByName(UCAPAN_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(UCAPAN_SHEET_NAME);
  }
  setupUcapanSheetHeaders(sheet);
  return sheet;
}

/**
 * Membuat response JSON untuk client dengan format ganda (success & status)
 */
function createResponse(data) {
  if (data && typeof data === 'object') {
    if (data.success !== undefined && data.status === undefined) {
      data.status = data.success ? 'success' : 'error';
    }
    if (data.status !== undefined && data.success === undefined) {
      data.success = (data.status === 'success');
    }
  }
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Menangani permintaan GET
 * action: getGuests, getGuest, getStats, checkIn, searchGuest
 */
function doGet(e) {
  try {
    const action = e && e.parameter ? e.parameter.action : null;
    
    if (!action) {
      return createResponse({ 
        success: false, 
        status: 'error', 
        message: 'Parameter action tidak ditemukan. Contoh: ?action=getGuests' 
      });
    }

    let result;
    switch (action) {
      case 'getGuests':
        result = getGuests();
        break;
      case 'getGuest':
        result = getGuest(e.parameter.qr || e.parameter.qrCode);
        break;
      case 'getStats':
        result = getStats();
        break;
      case 'checkIn':
        result = checkIn(e.parameter.qr || e.parameter.qrCode);
        break;
      case 'searchGuest':
        result = searchGuest(e.parameter.keyword || e.parameter.q);
        break;
      case 'getWishes':
      case 'getUcapan':
        result = getWishes();
        break;
      case 'saveUcapan':
      case 'saveWish': {
        const qr = e.parameter.qr || e.parameter.qrCode || '';
        const ucapan = e.parameter.ucapan || e.parameter.pesan || '';
        const nama = e.parameter.nama || e.parameter.name || '';
        const kehadiran = e.parameter.kehadiran || e.parameter.attendance || '';
        result = saveUcapan(qr, ucapan, nama, kehadiran);
        break;
      }
      default:
        result = { success: false, status: 'error', message: 'Action GET tidak valid: ' + action };
    }
    
    return createResponse(result);
  } catch (error) {
    return createResponse({ success: false, status: 'error', message: 'Terjadi kesalahan server: ' + error.message });
  }
}

/**
 * Menangani permintaan POST
 * action: addGuest, deleteGuest, updateGuest, bulkAdd/addMultipleGuests, saveUcapan, getWishes
 */
function doPost(e) {
  try {
    let postData = {};
    if (e && e.postData && e.postData.contents) {
      try {
        postData = JSON.parse(e.postData.contents);
      } catch (err) {
        postData = e.parameter || {};
      }
    } else if (e && e.parameter) {
      postData = e.parameter;
    }

    const action = postData.action || (e && e.parameter ? e.parameter.action : null);

    if (!action) {
      return createResponse({ success: false, status: 'error', message: 'Parameter action tidak ditemukan dalam body POST' });
    }

    let result;
    switch (action) {
      case 'addGuest': {
        const guestData = postData.data || {
          nama: postData.nama || postData.name,
          nohp: postData.nohp || postData.no_hp || postData.phone || '',
          jumlah: postData.jumlah || postData.pax || 1
        };
        result = addGuest(guestData);
        break;
      }
      case 'deleteGuest': {
        const qr = postData.qr || postData.qrCode || (postData.data && (postData.data.qr || postData.data.qrCode));
        result = deleteGuest(qr);
        break;
      }
      case 'updateGuest':
        result = updateGuest(postData.data || postData);
        break;
      case 'bulkAdd':
      case 'addMultipleGuests': {
        let guestsList = postData.guests;
        if (!guestsList && postData.names && Array.isArray(postData.names)) {
          guestsList = postData.names.map(function(n) {
            return { nama: n, nohp: '', jumlah: 1 };
          });
        }
        result = bulkAdd(guestsList || []);
        break;
      }
      case 'saveUcapan':
      case 'saveWish': {
        const qr = postData.qr || postData.qrCode || '';
        const ucapan = postData.ucapan || postData.pesan || '';
        const nama = postData.nama || postData.name || '';
        const kehadiran = postData.kehadiran || postData.attendance || '';
        result = saveUcapan(qr, ucapan, nama, kehadiran);
        break;
      }
      case 'getWishes':
      case 'getUcapan': {
        result = getWishes();
        break;
      }
      default:
        result = { success: false, status: 'error', message: 'Action POST tidak valid: ' + action };
    }

    return createResponse(result);
  } catch (error) {
    return createResponse({ success: false, status: 'error', message: 'Terjadi kesalahan server: ' + error.message });
  }
}

/**
 * Mengatur header sheet Tamu dengan format tebal dan background
 */
function setupSheetHeaders(sheetToSetup) {
  const sheet = sheetToSetup || getSheet();
  const headers = ['No', 'Nama', 'No HP', 'Jumlah Tamu', 'Kode QR', 'Status', 'Waktu Hadir', 'Ucapan', 'Waktu Ucapan', 'Konfirmasi Kehadiran'];
  
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#d9ead3');
  } else {
    // Tambahkan kolom baru jika belum ada
    const currentCols = sheet.getLastColumn();
    if (currentCols < headers.length) {
      for (let i = currentCols + 1; i <= headers.length; i++) {
        sheet.getRange(1, i).setValue(headers[i - 1]).setFontWeight('bold').setBackground('#d9ead3');
      }
    }
  }
}

/**
 * Mengatur header sheet Ucapan (log ucapan kronologis tamu)
 */
function setupUcapanSheetHeaders(sheetToSetup) {
  const sheet = sheetToSetup || getUcapanSheet();
  const headers = ['No', 'Waktu', 'Nama', 'Kode QR', 'Ucapan', 'Kehadiran'];

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#cfe2f3');
  } else if (sheet.getLastColumn() < headers.length) {
    sheet.getRange(1, headers.length).setValue(headers[headers.length - 1])
      .setFontWeight('bold')
      .setBackground('#cfe2f3');
  }
}

/**
 * Menambahkan menu kustom saat spreadsheet dibuka
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Buku Tamu QR')
    .addItem('Setup Sheet (Tamu & Ucapan)', 'setupSheet')
    .addItem('Generate QR untuk Semua Tamu yang Belum Punya', 'generateQRForAll')
    .addToUi();
}

/**
 * Fungsi pembantu untuk menu setup
 */
function setupSheet() {
  setupSheetHeaders();
  setupUcapanSheetHeaders();
  SpreadsheetApp.getUi().alert('Setup Sheet Tamu & Ucapan berhasil!');
}

/**
 * Menghasilkan kode QR unik (Format: WD-XXXXXXXX)
 */
function generateQRCode(sheet) {
  const chars = '0123456789ABCDEF';
  let isUnique = false;
  let newQR = '';
  
  // Ambil semua data QR yang ada untuk validasi
  let existingQRs = [];
  if (sheet.getLastRow() > 1) {
    existingQRs = sheet.getRange(2, 5, sheet.getLastRow() - 1, 1).getValues().flat();
  }

  while (!isUnique) {
    newQR = 'WD-';
    for (let i = 0; i < 8; i++) {
      newQR += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existingQRs.includes(newQR)) {
      isUnique = true;
    }
  }
  
  return newQR;
}

/**
 * Mendapatkan timestamp saat ini untuk zona waktu Jakarta
 */
function getCurrentTimestamp() {
  const now = new Date();
  return Utilities.formatDate(now, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
}

/**
 * Mengubah array baris menjadi object dengan alias lengkap
 */
function rowToObject(row) {
  return {
    no: row[0],
    nama: row[1],
    name: row[1],
    namaLengkap: row[1],
    nohp: row[2],
    no_hp: row[2],
    phone: row[2],
    jumlah: row[3],
    jumlahTamu: row[3],
    pax: row[3],
    qr: row[4],
    qrCode: row[4],
    status: row[5],
    waktuHadir: row[6],
    timestamp: row[6],
    checkInTime: row[6],
    ucapan: row[7] || '',
    pesan: row[7] || '',
    waktuUcapan: row[8] || '',
    kehadiran: row[9] || '',
    attendance: row[9] || ''
  };
}

/**
 * Menambahkan tamu baru
 */
function addGuest(data) {
  if (!data || !data.nama) {
    return { success: false, status: 'error', message: 'Nama tamu diperlukan' };
  }

  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  const no = lastRow === 0 ? 1 : lastRow;
  const qr = generateQRCode(sheet);
  const status = 'Belum Hadir';
  const jumlah = parseInt(data.jumlah || data.pax) || 1;
  const nohp = data.nohp || data.no_hp || data.phone || '';
  
  const rowData = [
    no,
    data.nama,
    nohp,
    jumlah,
    qr,
    status,
    '',
    '',
    '',
    ''
  ];
  
  sheet.appendRow(rowData);
  
  const guestObj = {
    no: no,
    nama: data.nama,
    name: data.nama,
    namaLengkap: data.nama,
    nohp: nohp,
    no_hp: nohp,
    jumlah: jumlah,
    pax: jumlah,
    qr: qr,
    qrCode: qr,
    status: status,
    waktuHadir: '',
    timestamp: '',
    checkInTime: '',
    ucapan: '',
    pesan: '',
    kehadiran: ''
  };
  
  return { 
    success: true, 
    status: 'success',
    message: 'Tamu berhasil ditambahkan', 
    data: guestObj,
    guest: guestObj
  };
}

/**
 * Mendapatkan daftar semua tamu
 */
function getGuests() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) {
    return { success: true, data: [] };
  }
  
  const numCols = Math.max(sheet.getLastColumn(), 10);
  const data = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  const guests = data.map(row => rowToObject(row));
  
  return { success: true, data: guests };
}

/**
 * Membersihkan dan mengekstrak kode QR dari URL atau string mentah
 */
function cleanQRCode(qr) {
  if (!qr) return '';
  qr = qr.toString().trim();
  
  // 1. Ekstrak format WD-XXXXXXXX jika ada di dalam string/URL
  const matchWD = qr.match(/WD-[A-Za-z0-9]+/i);
  if (matchWD) {
    return matchWD[0].toUpperCase();
  }
  
  // 2. Ekstrak parameter qr=... jika berupa URL
  const matchParam = qr.match(/[?&]qr=([^&#\s]+)/i);
  if (matchParam && matchParam[1]) {
    try {
      return decodeURIComponent(matchParam[1]).trim().toUpperCase();
    } catch (e) {
      return matchParam[1].trim().toUpperCase();
    }
  }
  
  return qr.toUpperCase();
}

/**
 * Mendapatkan data satu tamu berdasarkan kode QR
 */
function getGuest(qrCode) {
  if (!qrCode) return { success: false, status: 'error', message: 'Kode QR diperlukan' };

  const cleanQR = cleanQRCode(qrCode);
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return { success: false, status: 'error', message: 'Data tamu kosong' };
  
  const numCols = Math.max(sheet.getLastColumn(), 8);
  const data = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  
  for (let i = 0; i < data.length; i++) {
    const rowQR = cleanQRCode(data[i][4]);
    if (rowQR === cleanQR) {
      const guestObj = rowToObject(data[i]);
      return { success: true, status: 'success', data: guestObj, guest: guestObj };
    }
  }
  
  return { success: false, status: 'error', message: 'Tamu dengan kode QR tersebut tidak ditemukan' };
}

/**
 * Melakukan check-in untuk tamu (Hadir)
 */
function checkIn(qrCode) {
  if (!qrCode) return { success: false, status: 'error', message: 'Kode QR diperlukan' };

  const cleanQR = cleanQRCode(qrCode);
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return { success: false, status: 'error', message: 'Data tamu kosong' };
  
  const qrs = sheet.getRange(2, 5, lastRow - 1, 1).getValues().flat();
  const cleanQRs = qrs.map(q => cleanQRCode(q));
  const rowIndex = cleanQRs.indexOf(cleanQR);
  
  if (rowIndex === -1) {
    return { success: false, status: 'error', message: 'Kode QR tidak ditemukan: ' + cleanQR };
  }
  
  // rowIndex adalah index array (0-based), baris di sheet adalah rowIndex + 2
  const actualRow = rowIndex + 2;
  const status = sheet.getRange(actualRow, 6).getValue();
  const waktuHadir = sheet.getRange(actualRow, 7).getValue();
  const nama = sheet.getRange(actualRow, 2).getValue();
  
  const numCols = Math.max(sheet.getLastColumn(), 8);
  if (status === 'Hadir') {
    return { 
      success: true, 
      status: 'success',
      alreadyCheckedIn: true,
      message: `Tamu ${nama} sudah check-in sebelumnya pada ${waktuHadir}.`, 
      data: rowToObject(sheet.getRange(actualRow, 1, 1, numCols).getValues()[0]) 
    };
  }
  
  const timestamp = getCurrentTimestamp();
  sheet.getRange(actualRow, 6).setValue('Hadir');
  sheet.getRange(actualRow, 7).setValue(timestamp);
  
  return { 
    success: true, 
    status: 'success',
    alreadyCheckedIn: false,
    message: `Check-in berhasil untuk tamu ${nama}!`, 
    data: rowToObject(sheet.getRange(actualRow, 1, 1, numCols).getValues()[0]) 
  };
}

/**
 * Menghapus tamu berdasarkan kode QR
 */
function deleteGuest(qrCode) {
  if (!qrCode) return { success: false, status: 'error', message: 'Kode QR diperlukan' };

  const cleanQR = cleanQRCode(qrCode);
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return { success: false, status: 'error', message: 'Data tamu kosong' };
  
  const qrs = sheet.getRange(2, 5, lastRow - 1, 1).getValues().flat();
  const cleanQRs = qrs.map(q => cleanQRCode(q));
  const rowIndex = cleanQRs.indexOf(cleanQR);
  
  if (rowIndex === -1) {
    return { success: false, status: 'error', message: 'Kode QR tidak ditemukan' };
  }
  
  sheet.deleteRow(rowIndex + 2);
  updateRowNumbers(sheet);
  
  return { success: true, status: 'success', message: 'Data tamu berhasil dihapus' };
}

/**
 * Memperbarui nomor urut setelah penghapusan
 */
function updateRowNumbers(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const formulas = [];
    for (let i = 2; i <= lastRow; i++) {
      formulas.push([i - 1]);
    }
    sheet.getRange(2, 1, lastRow - 1, 1).setValues(formulas);
  }
}

/**
 * Memperbarui data tamu
 */
function updateGuest(data) {
  if (!data || !data.qr) return { success: false, message: 'Data dan Kode QR diperlukan' };

  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return { success: false, message: 'Data tamu kosong' };
  
  const qrs = sheet.getRange(2, 5, lastRow - 1, 1).getValues().flat();
  const rowIndex = qrs.indexOf(data.qr);
  
  if (rowIndex === -1) {
    return { success: false, message: 'Kode QR tidak ditemukan' };
  }
  
  const actualRow = rowIndex + 2;
  
  if (data.nama !== undefined) sheet.getRange(actualRow, 2).setValue(data.nama);
  if (data.nohp !== undefined) sheet.getRange(actualRow, 3).setValue(data.nohp);
  if (data.jumlah !== undefined) sheet.getRange(actualRow, 4).setValue(data.jumlah);
  
  return { success: true, message: 'Data tamu berhasil diperbarui' };
}

/**
 * Mendapatkan statistik tamu
 */
function getStats() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  let stats = {
    total: 0,
    hadir: 0,
    attended: 0,
    belumHadir: 0,
    pending: 0,
    totalTamu: 0,
    totalPax: 0,
    totalHadirTamu: 0,
    attendedPax: 0
  };
  
  if (lastRow <= 1) return { success: true, status: 'success', data: stats };
  
  const data = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  
  data.forEach(row => {
    stats.total++;
    let jumlah = parseInt(row[3]) || 1;
    stats.totalTamu += jumlah;
    stats.totalPax += jumlah;
    
    if (row[5] === 'Hadir') {
      stats.hadir++;
      stats.attended++;
      stats.totalHadirTamu += jumlah;
      stats.attendedPax += jumlah;
    } else {
      stats.belumHadir++;
      stats.pending++;
    }
  });
  
  return { success: true, status: 'success', data: stats };
}

/**
 * Mencari tamu berdasarkan nama (case-insensitive)
 */
function searchGuest(keyword) {
  if (!keyword) return { success: false, message: 'Kata kunci pencarian diperlukan' };
  
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return { success: true, data: [] };
  
  const data = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  const searchLower = keyword.toLowerCase();
  
  const results = data.filter(row => row[1].toString().toLowerCase().includes(searchLower))
                      .map(row => rowToObject(row));
                      
  return { success: true, data: results };
}

/**
 * Menambahkan banyak tamu sekaligus
 */
function bulkAdd(guestsArray) {
  if (!Array.isArray(guestsArray) || guestsArray.length === 0) {
    return { success: false, message: 'Array data tamu tidak valid atau kosong' };
  }
  
  const sheet = getSheet();
  let lastRow = sheet.getLastRow();
  let currentNo = lastRow === 0 ? 1 : lastRow;
  
  const newRows = [];
  
  // Cache existings QRs to optimize generation
  let existingQRs = [];
  if (lastRow > 1) {
    existingQRs = sheet.getRange(2, 5, lastRow - 1, 1).getValues().flat();
  }
  const chars = '0123456789ABCDEF';
  
  guestsArray.forEach(guest => {
    if (guest && guest.nama) {
      let isUnique = false;
      let newQR = '';
      while (!isUnique) {
        newQR = 'WD-';
        for (let i = 0; i < 8; i++) {
          newQR += chars[Math.floor(Math.random() * chars.length)];
        }
        if (!existingQRs.includes(newQR)) {
          isUnique = true;
          existingQRs.push(newQR); // add to check subsequent creations
        }
      }
      
      newRows.push([
        currentNo++,
        guest.nama,
        guest.nohp || '',
        guest.jumlah || 1,
        newQR,
        'Belum Hadir',
        '',
        '',
        '',
        ''
      ]);
    }
  });
  
  if (newRows.length > 0) {
    sheet.getRange(lastRow + 1, 1, newRows.length, 10).setValues(newRows);
  }
  
  return { success: true, message: `${newRows.length} tamu berhasil ditambahkan` };
}

/**
 * Menyimpan ucapan/doa dari tamu
 * Disimpan di sheet 'Ucapan' (log kronologis) dan diupdate di sheet 'Tamu'
 */
function saveUcapan(qrCode, ucapan, nama, kehadiran) {
  if (!ucapan || ucapan.toString().trim() === '') {
    return { success: false, status: 'error', message: 'Ucapan dan doa tidak boleh kosong' };
  }
  
  const timestamp = getCurrentTimestamp();
  const cleanQR = cleanQRCode(qrCode);
  let senderName = (nama || '').toString().trim();
  const attendance = (kehadiran || '').toString().trim();
  
  // 1. Update data tamu di sheet Tamu jika kode QR valid
  if (cleanQR) {
    try {
      const guestSheet = getSheet();
      const lastRow = guestSheet.getLastRow();
      if (lastRow > 1) {
        const qrs = guestSheet.getRange(2, 5, lastRow - 1, 1).getValues().flat();
        const cleanQRs = qrs.map(q => cleanQRCode(q));
        const rowIndex = cleanQRs.indexOf(cleanQR);
        if (rowIndex !== -1) {
          const rowNum = rowIndex + 2;
          if (!senderName) {
            senderName = guestSheet.getRange(rowNum, 2).getValue();
          }
          guestSheet.getRange(rowNum, 8).setValue(ucapan);
          guestSheet.getRange(rowNum, 9).setValue(timestamp);
          guestSheet.getRange(rowNum, 10).setValue(attendance);
        }
      }
    } catch (e) {
      console.warn('Gagal sinkron ke sheet Tamu: ' + e.message);
    }
  }
  
  if (!senderName) {
    senderName = 'Tamu Undangan';
  }
  
  // 2. Simpan sebagai entri log kronologis di sheet 'Ucapan' pada spreadsheet yang sama
  const ucapanSheet = getUcapanSheet();
  const lastUcapanRow = ucapanSheet.getLastRow();
  const no = lastUcapanRow <= 0 ? 1 : lastUcapanRow;
  
  const newRow = [
    no,
    timestamp,
    senderName,
    cleanQR,
    ucapan,
    attendance
  ];
  
  ucapanSheet.appendRow(newRow);
  
  const wishObj = {
    no: no,
    waktu: timestamp,
    timestamp: timestamp,
    nama: senderName,
    name: senderName,
    qr: cleanQR,
    qrCode: cleanQR,
    ucapan: ucapan,
    pesan: ucapan,
    kehadiran: attendance,
    attendance: attendance
  };
  
  return { 
    success: true, 
    status: 'success', 
    message: 'Ucapan dan doa berhasil dikirim dan tersimpan',
    data: wishObj
  };
}

/**
 * Mengambil semua log ucapan tamu, diurutkan berdasarkan waktu menulis ucapan (terbaru di atas)
 */
function getWishes() {
  try {
    const ucapanSheet = getUcapanSheet();
    const lastRow = ucapanSheet.getLastRow();
    
    let wishes = [];
    
    if (lastRow > 1) {
      const data = ucapanSheet.getRange(2, 1, lastRow - 1, Math.max(ucapanSheet.getLastColumn(), 5)).getValues();
      wishes = data.map(function(row) {
        return {
          no: row[0],
          waktu: row[1] ? row[1].toString() : '',
          timestamp: row[1] ? row[1].toString() : '',
          nama: row[2] || 'Tamu Undangan',
          name: row[2] || 'Tamu Undangan',
          qr: row[3] || '',
          qrCode: row[3] || '',
          ucapan: row[4] || '',
          pesan: row[4] || '',
          kehadiran: row[5] || '',
          attendance: row[5] || ''
        };
      });
      // Urutan berdasarkan waktu menulis ucapan: terbaru di atas (newest first)
      wishes.reverse();
    } else {
      // Fallback: Jika sheet Ucapan baru dibuat, ambil dari sheet Tamu jika ada
      const guestSheet = getSheet();
      const guestLastRow = guestSheet.getLastRow();
      if (guestLastRow > 1) {
        const guestData = guestSheet.getRange(2, 1, guestLastRow - 1, Math.min(guestSheet.getLastColumn(), 10)).getValues();
        guestData.forEach(function(row, idx) {
          const ucapanText = row[7];
          if (ucapanText && ucapanText.toString().trim() !== '') {
            wishes.push({
              no: idx + 1,
              waktu: row[8] ? row[8].toString() : '',
              timestamp: row[8] ? row[8].toString() : '',
              nama: row[1] || 'Tamu Undangan',
              name: row[1] || 'Tamu Undangan',
              qr: row[4] || '',
              qrCode: row[4] || '',
              ucapan: ucapanText,
              pesan: ucapanText,
              kehadiran: row[9] || '',
              attendance: row[9] || ''
            });
          }
        });
        wishes.reverse();
      }
    }
    
    return {
      success: true,
      status: 'success',
      data: wishes,
      total: wishes.length
    };
  } catch (error) {
    return {
      success: false,
      status: 'error',
      message: 'Gagal mengambil data ucapan: ' + error.message,
      data: []
    };
  }
}

/**
 * Menghasilkan QR Code untuk semua baris yang belum memiliki QR Code.
 * Fungsi ini dijalankan dari menu kustom.
 */
function generateQRForAll() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) {
    SpreadsheetApp.getUi().alert('Belum ada data tamu.');
    return;
  }
  
  const qrs = sheet.getRange(2, 5, lastRow - 1, 1).getValues();
  let updatedCount = 0;
  
  for (let i = 0; i < qrs.length; i++) {
    if (!qrs[i][0] || qrs[i][0].toString().trim() === '') {
      const newQR = generateQRCode(sheet);
      sheet.getRange(i + 2, 5).setValue(newQR);
      updatedCount++;
    }
  }
  
  SpreadsheetApp.getUi().alert(`Selesai! ${updatedCount} kode QR baru telah dihasilkan.`);
}
