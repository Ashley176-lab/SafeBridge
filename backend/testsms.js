require("dotenv").config();

async function main() {
  const res = await fetch(
    "https://api.sandbox.africastalking.com/version1/messaging",
    {
      method: "POST",
      headers: {
        apiKey: process.env.AT_API_KEY,
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username: process.env.AT_USERNAME,
        to: process.env.TEST_PHONE,
        message: "SafeBridge test message",
      }),
    }
  );

  console.log("Status:", res.status);
  console.log(await res.text());
}

main();