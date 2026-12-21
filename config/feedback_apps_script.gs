/**
 * feedback_apps_script.gs
 *
 * Paste this into a Google Sheet's Apps Script editor (Extensions > Apps
 * Script), deploy it as a Web App, and point FEEDBACK_ENDPOINT in
 * index.html at the deployment URL. Every feedback submission on
 * the site will then also be appended as a new row here, in real time,
 * from every visitor — not just stored in one person's browser.
 *
 * SETUP
 * 1. Create a new Google Sheet (sheets.new).
 * 2. In row 1, add headers:  Date | Website | System | Name | Message | Status
 * 3. Extensions > Apps Script. Delete the placeholder code and paste
 *    in everything below.
 * 4. Click Deploy > New deployment.
 *      - Click the gear icon next to "Select type" and choose "Web app".
 *      - Description: anything, e.g. "Feedback receiver"
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Click Deploy. The first time, Google will ask you to authorize
 *    the script — approve it (it's your own script, acting on your
 *    own sheet).
 * 6. Copy the "Web app URL" shown after deploying (it ends in /exec).
 * 7. In index.html, find:
 *        const FEEDBACK_ENDPOINT = ...;
 *    and set it to your deployed Web App URL.
 *
 * That's it — no API keys, no billing, this runs on Google's free tier
 * for personal Apps Script usage.
 *
 * LIMITS (2026-12-21): the script itself cuts the name to 30 characters and the message to
 * 300, so a request sent straight to the URL (not through the form) cannot store more. A
 * request with no message is ignored. Text that starts with = + - @ is saved as plain text
 * (not as a sheet formula).
 *
 * UPDATING AN EXISTING DEPLOYMENT: paste this over the old code, then Deploy > Manage
 * deployments > pencil icon > Version: New version > Deploy. The /exec URL stays the same.
 *
 * NOTE: If you ever change the form's fields, update the `e.parameter`
 * lookups below to match.
 */

var NAME_MAX = 30, MESSAGE_MAX = 300;

// Cuts to a length, removes line breaks from short fields, and stops the sheet treating text as a formula.
function clean_(v, max, keepLines) {
  var t = String(v == null ? '' : v).replace(/\r/g, '');
  if (!keepLines) t = t.replace(/\n+/g, ' ');
  t = t.trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

function doPost(e) {
  try {
    var p = (e && e.parameter) || {};
    var message = clean_(p.Message, MESSAGE_MAX, true);
    if (!message) {
      return ContentService
        .createTextOutput(JSON.stringify({ status: 'ignored' }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var date = clean_(p.Date, 40) || Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
    var website = clean_(p.Website, 60);
    var system = clean_(p.System, 120);
    var name = clean_(p.Name, NAME_MAX);
    var status = clean_(p.Status, 20);

    sheet.appendRow([date, website, system, name, message, status]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Lets you sanity-check the deployment by visiting the URL directly
// in a browser — you should see this text instead of an error page.
function doGet(e) {
  return ContentService.createTextOutput('Feedback endpoint is live. POST submissions will be appended below the header row.');
}
