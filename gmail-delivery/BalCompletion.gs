// One-time email marking the completion of Bal-e-Jibril.
// Every reader gets the same email, sent individually. No reader details appear in it.

const BAL_COMPLETION_SENT_PROPERTY = "BAL_COMPLETION_SENT_AT";
const BAL_COMPLETION_RETRY_PROPERTY = "BAL_COMPLETION_RETRY_EMAILS";

/** Sends the completion email to the owner only. */
function sendBalCompletionPreviewToMe() {
  sendBalCompletionEmail_(getOwnerEmail_(), getBalCompletionBook_(), true);
  console.log(`Preview sent to the owner only. Active readers: ${getRecipientEmails_().length}.`);
}

/** Sends the completion email once to every active reader. A second run only retries failed addresses. */
function sendBalCompletionToReaders() {
  const properties = PropertiesService.getScriptProperties();
  const retryEmails = parseJsonArray_(properties.getProperty(BAL_COMPLETION_RETRY_PROPERTY));
  const previousSend = properties.getProperty(BAL_COMPLETION_SENT_PROPERTY);
  if (previousSend && !retryEmails.length) {
    throw new Error(`The Bal-e-Jibril completion email was already sent at ${previousSend}.`);
  }

  const book = getBalCompletionBook_();
  const recipients = getRecipientEmails_()
    .filter(email => !previousSend || retryEmails.includes(email));
  if (!recipients.length) throw new Error("No active readers to send to.");

  // Recorded before sending, so an interrupted run can never send to everyone twice.
  properties.setProperty(BAL_COMPLETION_SENT_PROPERTY, previousSend || new Date().toISOString());
  properties.deleteProperty(BAL_COMPLETION_RETRY_PROPERTY);

  const failed = [];
  recipients.forEach(email => {
    try {
      sendBalCompletionEmail_(email, book, false);
    } catch (error) {
      failed.push(email);
    }
  });
  if (failed.length) {
    properties.setProperty(BAL_COMPLETION_RETRY_PROPERTY, JSON.stringify(failed));
    throw new Error(`Sent to ${recipients.length - failed.length} of ${recipients.length} readers. Run again to retry the other ${failed.length}.`);
  }
  console.log(`Bal-e-Jibril completion email sent to ${recipients.length} active readers.`);
}

function getBalCompletionBook_() {
  const readings = GENERATED_READINGS.filter(reading => reading.collection.includes("بالِ جبریل"));
  const verses = readings.reduce((all, reading) => all.concat(reading.verses), []);
  return {
    readings: readings.length,
    verses: verses.length,
    words: verses.reduce((total, verse) => total + verse.words.length, 0),
    openingLines: readings[0].verses[0].lines
  };
}

function sendBalCompletionEmail_(recipient, book, isPreview) {
  const milestone = {
    number: `${book.readings} of ${book.readings}`,
    english: "Together we completed the whole journey, every reading in the book. Thank you for being part of it.",
    urdu: "ہم سب نے مل کر یہ پورا سفر طے کیا۔ اس میں شامل ہونے کا شکریہ۔"
  };
  const number = value => formatInteger_(value);
  const urduFont = "font-family:'Noto Nastaliq Urdu','Noto Naskh Arabic',serif;direction:rtl";
  const subject = `${isPreview ? "Preview · " : ""}We finished بالِ جبریل · Starting بانگِ درا on January 1`;
  const stat = (value, label) => `
    <td width="33%" style="padding:18px 6px;text-align:center;vertical-align:top">
      <p style="margin:0;color:#17352d;font-family:Georgia,serif;font-size:28px;line-height:1.2">${value}</p>
      <p style="margin:6px 0 0;color:#68716b;font-size:12px;line-height:1.4">${label}</p>
    </td>`;

  const htmlBody = `<!doctype html>
    <html><body style="margin:0;background:#f3efe6;color:#17352d;font-family:Arial,sans-serif">
      <div style="max-width:640px;margin:0 auto;padding:28px 14px 42px">
        <div style="padding:34px 24px;background:#fffdf8;border:1px solid #e3dacb;border-radius:5px;text-align:center">
          <p style="margin:0;color:#17352d;font-family:Georgia,serif;font-size:18px">${CONFIG.appName}</p>
          <h1 lang="ur" style="margin:22px 0 0;${urduFont};font-size:32px;font-weight:normal;line-height:2">بالِ جبریل کا سفر مکمل ہوا</h1>
          <p style="margin:6px 0 0;font-family:Georgia,serif;font-size:22px;line-height:1.4">We finished Bal-e-Jibril, together</p>
          <p style="margin:18px auto 0;max-width:500px;color:#4d5852;font-family:Georgia,serif;font-size:16px;line-height:1.7">One poem each morning, from the first ghazal to the last verse. That is a whole book of Iqbal, read slowly and with care.</p>

          <div style="margin:28px 0 0;padding:24px 18px;background:#17352d;border-radius:5px">
            <p style="margin:0 0 12px;color:#e6b87d;font-family:Georgia,serif;font-size:36px;line-height:1.2">${milestone.number}</p>
            <p style="margin:0;color:#fffdf8;font-family:Georgia,serif;font-size:17px;line-height:1.6">${milestone.english}</p>
            <p lang="ur" style="margin:12px 0 0;color:#fffdf8;${urduFont};font-size:17px;line-height:2.1">${milestone.urdu}</p>
          </div>

          <p style="margin:30px 0 0;color:#4d5852;font-size:14px;font-weight:bold">What the whole book held</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 0"><tr>
            ${stat(number(book.readings), "poems, ghazals and quatrains")}
            ${stat(number(book.verses), "couplets and stanzas explained")}
            ${stat(number(book.words), "word meanings along the way")}
          </tr></table>
          <p style="margin:14px auto 0;max-width:500px;color:#4d5852;font-family:Georgia,serif;font-size:15px;line-height:1.7">Among them were two of Iqbal's great long poems, Masjid-e-Qurtuba and the 99 couplets of Saqi Nama.</p>

          <div style="margin:30px 0 0;padding:24px 0 0;border-top:1px solid #eadfce">
            <p style="margin:0;color:#4d5852;font-family:Georgia,serif;font-size:15px;line-height:1.6">We began with these lines. They are a good place to pause, too.</p>
            <p lang="ur" style="margin:12px 0 0;${urduFont};font-size:25px;line-height:2.15">${book.openingLines.join("<br>")}</p>
          </div>

          <div style="margin:26px 0 0;padding:24px 0 0;border-top:1px solid #eadfce">
            <p lang="ur" style="margin:0;${urduFont};font-size:24px;line-height:2">یکم جنوری ۲۰۲۷ سے: بانگِ درا</p>
            <p style="margin:6px 0 0;color:#9b6b35;font-family:Georgia,serif;font-size:19px;line-height:1.4">Coming next, from January 1, 2027: Bang-e-Dra</p>
            <p style="margin:8px auto 0;max-width:500px;color:#4d5852;font-family:Georgia,serif;font-size:16px;line-height:1.7">We start the new year with Iqbal's first Urdu collection. It has 200 readings and opens with Himala, his poem to the Himalayas. It will arrive the same way, one poem each morning, and there is nothing you need to do.</p>
          </div>
        </div>
        <p style="margin:22px 0 0;text-align:center;color:#68716b;font-size:12px;line-height:1.6">Questions? Write to <a href="mailto:${CONFIG.contactEmail}" style="color:#68716b">${CONFIG.contactEmail}</a>.<br>To stop these emails, use the <a href="${CONFIG.unsubscribeFormUrl}" style="color:#68716b">unsubscribe form</a>.</p>
      </div>
    </body></html>`;

  const plainText = [
    "بالِ جبریل کا سفر مکمل ہوا\nWe finished Bal-e-Jibril, together",
    "One poem each morning, from the first ghazal to the last verse. That is a whole book of Iqbal, read slowly and with care.",
    `${milestone.number}\n${milestone.english}\n${milestone.urdu}`,
    `What the whole book held\n${number(book.readings)} poems, ghazals and quatrains\n${number(book.verses)} couplets and stanzas explained\n${number(book.words)} word meanings along the way`,
    "Among them were two of Iqbal's great long poems, Masjid-e-Qurtuba and the 99 couplets of Saqi Nama.",
    `We began with these lines. They are a good place to pause, too.\n${book.openingLines.join("\n")}`,
    "یکم جنوری ۲۰۲۷ سے: بانگِ درا\nComing next, from January 1, 2027: Bang-e-Dra\nWe start the new year with Iqbal's first Urdu collection. It has 200 readings and opens with Himala, his poem to the Himalayas. It will arrive the same way, one poem each morning, and there is nothing you need to do.",
    `Questions? Write to ${CONFIG.contactEmail}.\nTo stop these emails, use the unsubscribe form: ${CONFIG.unsubscribeFormUrl}`
  ].join("\n\n");

  GmailApp.sendEmail(recipient, subject, plainText, { htmlBody, name: CONFIG.senderName });
}
