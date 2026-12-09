/**
 * loanrates.fyi: saves loan documents that visitors choose to send into a Google Drive folder.
 * Deploy as a web app: Execute as "Me", Who has access "Anyone". Paste the web app URL into
 * CK_DOC_URL in source/Main.dc.html. Files stay private to the folder's owner and its members.
 */
var FOLDER_ID = '1kN7NhBAdruSyuH-295kkiwiaT0FvFpFd';
var MAX_BYTES = 10 * 1024 * 1024;

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var bytes = Utilities.base64Decode(body.data || '');
    // Only real PDFs ("%PDF-") up to 10 MB are kept.
    var pdf = bytes.length > 5 && bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70;
    if (!pdf || bytes.length > MAX_BYTES) return out_({ ok: false, error: 'not a PDF or too large' });
    var product = String(body.product || 'Loan').replace(/[^\w ]/g, '').slice(0, 40);
    var email = String(body.email || '').slice(0, 120);
    var stamp = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HHmm');
    var name = stamp + ' ' + product + ' ' + Utilities.getUuid().slice(0, 6) + '.pdf';
    var file = DriveApp.getFolderById(FOLDER_ID).createFile(Utilities.newBlob(bytes, 'application/pdf', name));
    file.setDescription('From loanrates.fyi Check my rate. ' + (email ? 'Email: ' + email : 'No email given.'));
    return out_({ ok: true, url: file.getUrl() });
  } catch (err) {
    return out_({ ok: false, error: 'could not save' });
  }
}

function doGet() { return out_({ ok: true, service: 'loanrates.fyi document upload' }); }

// Run once from the editor to grant Drive access and check the folder opens.
function setup() { Logger.log('Saving to: ' + DriveApp.getFolderById(FOLDER_ID).getName()); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
