const { RABBITMQ_ADMIN_PASSWORD, RABBITMQ_PASSWORD } = process.env;
const credentials = Buffer.from(`stayse_admin:${RABBITMQ_ADMIN_PASSWORD}`).toString("base64");

async function put(path, body) {
  const response = await fetch(`http://rabbitmq:15672/api/${path}`, {
    method: "PUT",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`RabbitMQ setup failed for ${path}: ${response.status}`);
}

await put("users/communication", { password: RABBITMQ_PASSWORD, tags: "" });
const resources = "^(stayse[.]events$|communication[.].*)";
await put("permissions/stayse/communication", {
  configure: resources,
  write: resources,
  read: resources,
});
