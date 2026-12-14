// Google Apps Script source code template for SIKAP Online Sync (Two-Way: Sync & Tarik Data)
export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * =========================================================================
 * GOOGLE APPS SCRIPT BACKEND SIKAP (Sistem Informasi Karakter & Poin Murid)
 * Mendukung Sinkronisasi Penuh (Push) & Tarik Data (Pull)
 * =========================================================================
 * Petunjuk Instalasi:
 * 1. Buka Google Spreadsheet baru (atau yang sudah ada).
 * 2. Klik menu 'Ekstensi' > 'Apps Script'.
 * 3. Hapus semua kode default, lalu paste kode ini secara utuh.
 * 4. Klik tombol 'Terapkan' (Deploy) > 'Penerapan baru' (New deployment).
 * 5. Pilih jenis: 'Aplikasi Web' (Web app).
 * 6. Setel 'Jalankan sebagai': 'Saya' (Me).
 * 7. Setel 'Siapa yang memiliki akses': 'Siapa saja' (Anyone).
 * 8. Klik 'Terapkan' (Deploy), izinkan akses (Authorize access), lalu salin URL Web App.
 * 9. Tempelkan URL tersebut ke menu Setelan Google Sheets di aplikasi SIKAP.
 * =========================================================================
 */

var SHEET_HEADERS = {
  DATA_MURID: [
    'id', 'nisn', 'name', 'className', 'gender',
    'parentName', 'parentPhone', 'positivePoints',
    'negativePoints', 'totalPoints', 'status', 'notes', 'createdAt'
  ],
  RIWAYAT_POIN: [
    'id', 'studentId', 'studentName', 'studentNisn', 'studentClass',
    'categoryId', 'categoryName', 'type', 'points', 'date',
    'timestamp', 'notes', 'teacherId', 'teacherName', 'notifiedParent'
  ],
  KATEGORI_POIN: [
    'id', 'name', 'type', 'points', 'category', 'description'
  ],
  KATALOG_HADIAH: [
    'id', 'title', 'description', 'pointsCost', 'stock', 'icon', 'category'
  ],
  PENUKARAN_HADIAH: [
    'id', 'studentId', 'studentName', 'studentClass', 'rewardId',
    'rewardTitle', 'pointsCost', 'date', 'timestamp', 'status', 'approvedBy'
  ],
  AKUN_GURU: [
    'id', 'username', 'name', 'role', 'teacherType',
    'subject', 'className', 'phone', 'nip'
  ]
};

var NUMERIC_FIELDS = {
  positivePoints: true,
  negativePoints: true,
  totalPoints: true,
  points: true,
  pointsCost: true,
  stock: true,
  timestamp: true
};

var BOOLEAN_FIELDS = {
  notifiedParent: true
};

var TEXT_FIELDS = {
  id: true,
  nisn: true,
  studentId: true,
  studentNisn: true,
  categoryId: true,
  rewardId: true,
  teacherId: true,
  parentPhone: true,
  phone: true,
  nip: true,
  date: true,
  createdAt: true
};

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || '';
    var sheetId = params.sheetId || '';
    var postData = null;

    if (e && e.postData && e.postData.contents) {
      try {
        postData = JSON.parse(e.postData.contents);
        if (!action && postData.action) action = postData.action;
        if (!sheetId && postData.sheetId) sheetId = postData.sheetId;
      } catch (err) {
        // Ignore non-JSON body
      }
    }

    var ss = getSpreadsheet(sheetId);
    if (!ss) {
      return responseJSON({
        status: 'error',
        message: 'Spreadsheet tidak ditemukan. Pastikan ID Spreadsheet benar atau script terikat ke Google Sheet.'
      });
    }

    initSheets(ss);

    // 1. Ping / Cek Koneksi
    if (action === 'ping') {
      return responseJSON({
        status: 'success',
        message: 'Koneksi ke Google Apps Script berhasil!',
        spreadsheetName: ss.getName(),
        spreadsheetId: ss.getId(),
        counts: {
          students: countSheetRows(ss, 'DATA_MURID'),
          logs: countSheetRows(ss, 'RIWAYAT_POIN'),
          categories: countSheetRows(ss, 'KATEGORI_POIN'),
          rewards: countSheetRows(ss, 'KATALOG_HADIAH'),
          redemptions: countSheetRows(ss, 'PENUKARAN_HADIAH'),
          teachers: countSheetRows(ss, 'AKUN_GURU')
        },
        timestamp: new Date().toISOString()
      });
    }

    // 2. Tarik Data dari Google Sheet (GET / POST action=getData)
    if (!action || action === 'getData') {
      var students = getSheetData(ss, 'DATA_MURID');
      var logs = getSheetData(ss, 'RIWAYAT_POIN');
      var categories = getSheetData(ss, 'KATEGORI_POIN');
      var rewards = getSheetData(ss, 'KATALOG_HADIAH');
      var redemptions = getSheetData(ss, 'PENUKARAN_HADIAH');
      var teachers = getSheetData(ss, 'AKUN_GURU');

      return responseJSON({
        status: 'success',
        message: 'Data berhasil ditarik dari Google Sheet (' + ss.getName() + ').',
        spreadsheetName: ss.getName(),
        data: {
          students: students,
          logs: logs,
          categories: categories,
          rewards: rewards,
          redemptions: redemptions,
          teachers: teachers,
          updatedAt: new Date().toISOString()
        }
      });
    }

    // 3. Sinkronisasi / Simpan Semua Data ke Google Sheet (POST action=syncAll)
    if (action === 'syncAll' && postData) {
      var syncedCounts = {};

      if (Array.isArray(postData.students)) {
        saveSheetData(ss, 'DATA_MURID', postData.students, SHEET_HEADERS.DATA_MURID);
        syncedCounts.students = postData.students.length;
      }
      if (Array.isArray(postData.logs)) {
        saveSheetData(ss, 'RIWAYAT_POIN', postData.logs, SHEET_HEADERS.RIWAYAT_POIN);
        syncedCounts.logs = postData.logs.length;
      }
      if (Array.isArray(postData.categories)) {
        saveSheetData(ss, 'KATEGORI_POIN', postData.categories, SHEET_HEADERS.KATEGORI_POIN);
        syncedCounts.categories = postData.categories.length;
      }
      if (Array.isArray(postData.rewards)) {
        saveSheetData(ss, 'KATALOG_HADIAH', postData.rewards, SHEET_HEADERS.KATALOG_HADIAH);
        syncedCounts.rewards = postData.rewards.length;
      }
      if (Array.isArray(postData.redemptions)) {
        saveSheetData(ss, 'PENUKARAN_HADIAH', postData.redemptions, SHEET_HEADERS.PENUKARAN_HADIAH);
        syncedCounts.redemptions = postData.redemptions.length;
      }
      if (Array.isArray(postData.teachers)) {
        saveSheetData(ss, 'AKUN_GURU', postData.teachers, SHEET_HEADERS.AKUN_GURU);
        syncedCounts.teachers = postData.teachers.length;
      }

      return responseJSON({
        status: 'success',
        message: 'Semua data SIKAP berhasil disinkronkan ke Google Sheet "' + ss.getName() + '"!',
        spreadsheetName: ss.getName(),
        counts: syncedCounts,
        timestamp: new Date().toISOString()
      });
    }

    // 4. Tambah Poin Murid Cepat (POST action=addPoint)
    if (action === 'addPoint' && postData) {
      var logSheet = ss.getSheetByName('RIWAYAT_POIN');
      var nowTs = postData.timestamp || Date.now();
      var nowDate = postData.date || new Date(nowTs).toISOString().split('T')[0];

      logSheet.appendRow([
        postData.id || ('LOG_' + nowTs),
        postData.studentId || '',
        postData.studentName || '',
        postData.studentNisn || '',
        postData.studentClass || '',
        postData.categoryId || '',
        postData.categoryName || '',
        postData.type || 'positive',
        Number(postData.points) || 0,
        nowDate,
        nowTs,
        postData.notes || '',
        postData.teacherId || '',
        postData.teacherName || '',
        Boolean(postData.notifiedParent)
      ]);

      return responseJSON({
        status: 'success',
        message: 'Poin berhasil dicatat ke Google Sheet.',
        logId: postData.id
      });
    }

    return responseJSON({ status: 'error', message: 'Action tidak dikenal: ' + action });
  } catch (error) {
    return responseJSON({ status: 'error', message: error.toString() });
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {
      // Ignore lock release error
    }
  }
}

function getSpreadsheet(sheetId) {
  if (sheetId && String(sheetId).trim() !== '') {
    return SpreadsheetApp.openById(String(sheetId).trim());
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function initSheets(ss) {
  var sheetNames = Object.keys(SHEET_HEADERS);
  for (var i = 0; i < sheetNames.length; i++) {
    var name = sheetNames[i];
    var headers = SHEET_HEADERS[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.appendRow(headers);
      formatHeaderRow(sheet, headers.length);
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      formatHeaderRow(sheet, headers.length);
    }
  }
}

function formatHeaderRow(sheet, colCount) {
  sheet.getRange(1, 1, 1, colCount)
    .setBackground('#1e40af')
    .setFontColor('#ffffff')
    .setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function countSheetRows(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return 0;
  var lastRow = sheet.getLastRow();
  return lastRow > 1 ? lastRow - 1 : 0;
}

function getSheetData(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];

  var range = sheet.getDataRange();
  var rawValues = range.getValues();
  var displayValues = range.getDisplayValues();
  if (rawValues.length <= 1) return [];

  var headers = displayValues[0];
  var results = [];

  for (var r = 1; r < rawValues.length; r++) {
    var rawRow = rawValues[r];
    var dispRow = displayValues[r];
    var hasValue = false;
    var item = {};

    for (var c = 0; c < headers.length; c++) {
      var key = String(headers[c] || '').trim();
      if (!key) continue;

      var dispVal = dispRow[c];
      var rawVal = rawRow[c];
      if (dispVal !== '' && dispVal !== null && dispVal !== undefined) {
        hasValue = true;
      }

      if (NUMERIC_FIELDS[key]) {
        var num = Number(rawVal);
        item[key] = isNaN(num) ? (Number(dispVal) || 0) : num;
      } else if (BOOLEAN_FIELDS[key]) {
        if (typeof rawVal === 'boolean') {
          item[key] = rawVal;
        } else {
          var sBool = String(dispVal).toLowerCase();
          item[key] = sBool === 'true' || sBool === 'ya' || sBool === 'sudah' || sBool === '1';
        }
      } else if (TEXT_FIELDS[key]) {
        item[key] = dispVal !== undefined && dispVal !== null ? String(dispVal).trim() : '';
      } else {
        item[key] = dispVal !== undefined && dispVal !== null ? String(dispVal) : '';
      }
    }

    if (hasValue) {
      results.push(item);
    }
  }

  return results;
}

function saveSheetData(ss, sheetName, dataArray, defaultHeaders) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);

  // Build ordered headers: canonical headers first, plus any extra keys present
  var headers = defaultHeaders ? defaultHeaders.slice() : [];
  var headerMap = {};
  for (var d = 0; d < headers.length; d++) {
    headerMap[headers[d]] = true;
  }

  for (var k = 0; k < dataArray.length; k++) {
    var objKeys = Object.keys(dataArray[k] || {});
    for (var j = 0; j < objKeys.length; j++) {
      var key = objKeys[j];
      // Jangan simpan password akun ke spreadsheet demi keamanan
      if (key === 'password' || key === 'avatar') continue;
      if (!headerMap[key]) {
        headerMap[key] = true;
        headers.push(key);
      }
    }
  }

  sheet.clearContents();
  if (headers.length === 0) return;

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  formatHeaderRow(sheet, headers.length);

  if (!dataArray || dataArray.length === 0) return;

  // Format kolom teks (NISN, No WA, ID, Tanggal) sebagai Plain Text agar angka 0 di depan tidak hilang
  for (var h = 0; h < headers.length; h++) {
    if (TEXT_FIELDS[headers[h]]) {
      sheet.getRange(2, h + 1, dataArray.length, 1).setNumberFormat('@');
    }
  }

  var rows = [];
  for (var i = 0; i < dataArray.length; i++) {
    var row = [];
    for (var c = 0; c < headers.length; c++) {
      var colName = headers[c];
      var val = dataArray[i][colName];
      if (val === undefined || val === null) {
        row.push('');
      } else if (TEXT_FIELDS[colName]) {
        row.push(String(val));
      } else {
        row.push(val);
      }
    }
    rows.push(row);
  }

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function responseJSON(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
`;
