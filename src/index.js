// UTF-8 Safe Base64 Encoder (no Buffer, no btoa)
function utf8ToBase64(str) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  const bytes = [];

  // Encode UTF-8
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);

    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xC0 | (code >> 6));
      bytes.push(0x80 | (code & 0x3F));
    } else if (code < 0xD800 || code >= 0xE000) {
      bytes.push(0xE0 | (code >> 12));
      bytes.push(0x80 | ((code >> 6) & 0x3F));
      bytes.push(0x80 | (code & 0x3F));
    } else {
      // Surrogate pair (emoji)
      i++;
      code = 0x10000 + (((code & 0x3FF) << 10) | (str.charCodeAt(i) & 0x3FF));
      bytes.push(0xF0 | (code >> 18));
      bytes.push(0x80 | ((code >> 12) & 0x3F));
      bytes.push(0x80 | ((code >> 6) & 0x3F));
      bytes.push(0x80 | (code & 0x3F));
    }
  }

  // Base64 encoding
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const triplet = ((bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0)) >>> 0;
    output += chars[(triplet >> 18) & 63] +
      chars[(triplet >> 12) & 63] +
      chars[(triplet >> 6) & 63] +
      chars[triplet & 63];
  }

  const padding = bytes.length % 3;
  if (padding === 1) output = output.slice(0, -2) + '==';
  else if (padding === 2) output = output.slice(0, -1) + '=';

  return output;
}

// ---------------------------------------------------------------------------
// Universal Mail Plugin
// ---------------------------------------------------------------------------
const defaultOptions = {
  provider: undefined, // "gmail", "sendgrid", "mailgun", "postmark", "brevo"
  apiKey: undefined,
  domain: undefined,
  from: undefined,
  log: true,
};

const { trader, log, options, net } = api;
const config = { ...defaultOptions, ...options };

function logError(msg) { log('[Mail⚠️] ' + msg); }
function logSuccess(msg) { log('[Mail✔️] ' + msg); }

function getProviderConfig() {
  switch (config.provider) {
    case "gmail":
      return {
        url: "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        headers: {
          "Authorization": `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        formatter: (to, subject, text) => {
          const mime = [
            `To: ${to}`,
            `Subject: =?UTF-8?B?${utf8ToBase64(subject)}?=`,
            'Content-Type: text/plain; charset="UTF-8"',
            'Content-Transfer-Encoding: base64',
            '',
            utf8ToBase64(text),
          ].join('\n');

          return { raw: utf8ToBase64(mime) };
        }

      };

    case "sendgrid":
      return {
        url: "https://api.sendgrid.com/v3/mail/send",
        headers: {
          "Authorization": `Bearer ${config.apiKey}`,
          "Content-Type": "application/json"
        },
        formatter: (to, subject, text) => ({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: config.from },
          subject,
          content: [{ type: "text/plain", value: text }]
        })
      };

    case "mailgun":
      if (!config.domain) {
        logError("Mailgun requires domain");
        return null;
      }
      return {
        url: `https://api.mailgun.net/v3/${config.domain}/messages`,
        headers: {
          "Authorization": `Basic ${utf8ToBase64(`api:${config.apiKey}`)}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        formatter: (to, subject, text) =>
          new URLSearchParams({
            from: config.from,
            to,
            subject,
            text
          }).toString()
      };

    case "postmark":
      return {
        url: "https://api.postmarkapp.com/email",
        headers: {
          "X-Postmark-Server-Token": config.apiKey,
          "Content-Type": "application/json"
        },
        formatter: (to, subject, text) => ({
          From: config.from,
          To: to,
          Subject: subject,
          TextBody: text,
        })
      };

    case "brevo":
      return {
        url: "https://api.brevo.com/v3/smtp/email",
        headers: {
          "api-key": config.apiKey,
          "Content-Type": "application/json"
        },
        formatter: (to, subject, text) => ({
          sender: { email: config.from },
          to: [{ email: to }],
          subject,
          textContent: text
        })
      };
  }
  return null;
}

// Setup validation
trader.addHook("setup", () => {
  if (!config.provider) {
    logError('Missing provider option');
  }
});

// Public API
api.addUtil("send", async function send(to, subject, text) {
  if (!trader.liveMode) return;

  if (typeof to !== "string" ||
    typeof subject !== "string" ||
    typeof text !== "string") {
    return { success: false, error: "Invalid parameters" };
  }

  const pc = getProviderConfig();
  if (!pc) {
    return { success: false, error: "Invalid or unsupported provider" };
  }

  const payload = pc.formatter(to, subject, text);

  try {
    const response = await net.post(pc.url, payload, { headers: pc.headers });

    if (response.status >= 200 && response.status < 300 && config.log) {
      logSuccess(`${to}: ${subject}`);
    }
    return { success: true, response };
  } catch (error) {
    if (config.log) logError(error.message);
    return { success: false, error: error.message };
  }
});
