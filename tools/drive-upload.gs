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
    // Every PDF or photo up to 10 MB is kept, whatever it shows. The type comes from the file's
    // first bytes, never from the name the visitor's device gave it.
    var kind = kind_(bytes);
    if (!kind || bytes.length > MAX_BYTES) return out_({ ok: false, error: 'not a PDF or photo, or too large' });
    var product = String(body.product || 'Loan').replace(/[^\w ]/g, '').slice(0, 40);
    var email = String(body.email || '').slice(0, 120);
    var stamp = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HHmm');
    var name = stamp + ' ' + product + ' ' + Utilities.getUuid().slice(0, 6) + '.' + kind.ext;
    var file = DriveApp.getFolderById(FOLDER_ID).createFile(Utilities.newBlob(bytes, kind.mime, name));
    var channel = String(body.channel || '').slice(0, 200), referrer = String(body.referrer || '').slice(0, 100);
    file.setDescription('From loanrates.fyi Check my rate. ' + (email ? 'Email: ' + email : 'No email given.') +
      (channel ? ' Channel: ' + channel + '.' : '') + (referrer ? ' Came from: ' + referrer + '.' : ''));
    return out_({ ok: true, url: file.getUrl() });
  } catch (err) {
    return out_({ ok: false, error: 'could not save' });
  }
}

function kind_(b) {
  var at = function (i, v) { return b.length > i && (b[i] & 255) === v; };
  var str = function (i, t) { for (var k = 0; k < t.length; k++) if (!at(i + k, t.charCodeAt(k))) return false; return true; };
  if (str(0, '%PDF')) return { ext: 'pdf', mime: 'application/pdf' };
  if (at(0, 0xFF) && at(1, 0xD8) && at(2, 0xFF)) return { ext: 'jpg', mime: 'image/jpeg' };
  if (at(0, 0x89) && str(1, 'PNG')) return { ext: 'png', mime: 'image/png' };
  if (str(0, 'RIFF') && str(8, 'WEBP')) return { ext: 'webp', mime: 'image/webp' };
  if (str(4, 'ftyp') && (str(8, 'heic') || str(8, 'heix') || str(8, 'mif1') || str(8, 'msf1') || str(8, 'heif'))) return { ext: 'heic', mime: 'image/heic' };
  return null;
}

function doGet() { return out_({ ok: true, service: 'loanrates.fyi document upload' }); }

// Run once from the editor to grant Drive access and check the folder opens.
function setup() { Logger.log('Saving to: ' + DriveApp.getFolderById(FOLDER_ID).getName()); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
