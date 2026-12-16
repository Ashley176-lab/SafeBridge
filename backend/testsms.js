require("dotenv").config();

async function main() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;

  const body = new URLSearchParams({
    To: process.env.TEST_PHONE,
    From: process.env.TWILIO_FROM,
    Body: "SafeBridge test message",
  });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    }
  );

  console.log("Status:", res.status);

  const data = await res.json();
  console.log("Message status:", data.status);
  console.log("Error code:", data.code);
  console.log("Error message:", data.message);
}

main();