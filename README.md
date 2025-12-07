# 📧 Universal Mail Plugin (Beta)

Send email notifications from your trading strategy using popular email providers. This plugin works in live mode only — sending is disabled during backtests.

> **Beta Notice:** Supported providers are implemented but not all fully tested yet.

---

## Supported Providers

Select using `provider` option:

> This plugin uses HTTP-based email APIs, not SMTP.
  Please follow your provider’s API documentation when configuring credentials.

| Provider | Value |
|---------|-------|
| Gmail API | `"gmail"` |
| SendGrid | `"sendgrid"` |
| Mailgun | `"mailgun"` |
| Postmark | `"postmark"` |
| Brevo (SendinBlue) | `"brevo"` |

Additional providers may be added in future updates.

---

## Setup

```js
trader.require("mail", {
  provider: "gmail",
  apiKey: "YOUR_ACCESS_TOKEN",
  from: "you@gmail.com"
});
````

### Example With Other Providers

**SendGrid**

```js
trader.require("mail", {
  provider: "sendgrid",
  apiKey: "SENDGRID_KEY",
  from: "bot@example.com"
});
```

**Mailgun**

```js
trader.require("mail", {
  provider: "mailgun",
  apiKey: "MAILGUN_KEY",
  domain: "mg.example.com",
  from: "bot@example.com"
});
```

> Required fields depend on provider.
> If a required option is missing, sending will fail with an error message.

---

## Sending Email

```js
plugin.mail.send("user@example.com", "Bot Started", "Trade bot is now active");
```

Sending is asynchronous and returns a result object:

```js
const { success, error } = await plugin.mail.send(...);

if (!success) {
  log("Mail sending failed:", error);
}
```

You may omit `await` for non-blocking use.

---

## Permissions

This plugin requires network access to the selected provider API domain.


```json
"permissions": {
  "network": {
    "origins": [
       "https://gmail.googleapis.com",
        "https://api.sendgrid.com",
        "https://api.mailgun.net",
        "https://api.postmarkapp.com",
        "https://api.brevo.com"
    ]
  }
}
```

Without network permission, this plugin cannot send email

---

## Notes

* Works only in **live trading mode**
* API keys must be kept secure in the host environment
* Not all providers tested for all features (Beta)
* Only plain text messages are supported currently

---

## Summary

| Feature                    |       Status       |
| -------------------------- | :----------------: |
| Multiple provider support  |          ✔         |
| Live-only sending          |          ✔         |
| UTF-8 support (emoji etc.) |          ✔         |
| HTML emails                |       Not Yet      |
| Attachments                |       Not yet      |
| SPAM-safe configuration    | Provider-dependent |

---

For issues or provider requests, please open an issue on the repository.

```
```
