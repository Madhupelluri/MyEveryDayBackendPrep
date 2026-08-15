const { Queue, Worker } = require('bullmq');
const connection = {
    host: '127.0.0.1',
    port: 6379
};
const notificationSystem = new Queue('email-queue', { connection });
const send = () => new Promise((res, rej) => {
    setTimeout(() => res(), 5000);
});
async function init() {
    const res = await notificationSystem.add('madhuEmail', {
        email: "madhu@gmail.com",
        subject: "madhu",
        body: "body"
    });
    console.log("job added", res.id);
}
const worker = new Worker('email-queue', async (job) => {
    console.log(`Worker started processing job ${job.id}`);
    await send();
    console.log(`Worker finished job ${job.id}`);
}, { connection });

module.exports = init;