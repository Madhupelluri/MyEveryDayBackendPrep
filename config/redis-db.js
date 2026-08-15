const { createClient } = require("redis");
const client = createClient({
    url: "redis://localhost:6379"
});
client.on("error", (err) => {
    console.log("Redis Client Error", err);
});
const connectRedis = async () => {
    if (!client.isOpen) {
        await client.connect();
        console.log("Successfully connected to Redis!");
    }
};
module.exports = {
    connectRedis,
    client
};