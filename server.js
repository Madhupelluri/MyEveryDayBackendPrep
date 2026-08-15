const express=require('express');
const app=express();
const { RedisStore } = require("connect-redis");
const {MongoStore}=require('connect-mongo');
const init=require('./messageQueues/bullmq')
const dotenv=require('dotenv');
const mongoose=require('mongoose');
const cors=require('cors');
const cookie=require('cookie-parser');
const session=require('express-session');
const {connectRedis,client}=require('./config/redis-db');
app.use(cors());
const jwt=require('jsonwebtoken');
dotenv.config();
app.use(express.json());
const routes=require('./routes/user-routes');
const {authorize,authenticate, ratelimiter}=require('./middleware/authorize');
app.use(session({
        store: new RedisStore({
            client: client
        }),
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 1000 * 60 * 60 * 24,
            httpOnly: true,
            secure: false,
            sameSite: "lax"
        }
    }));
app.get('/',ratelimiter,(req,res)=>{
    res.send({
        "message":"hello world"
    })
})
app.get('/api',authenticate,authorize('admin'),routes);
app.post('/userCreate',routes);
app.get('/userGet',routes);
app.put('/userUpdate/:id',routes);
app.patch('/userPatch/:id',routes);
app.delete('/userDelete/:id',routes);
app.post('/login',routes);
app.post('/profile',routes);
app.post('/refresh',routes);
app.get('/authorize',authorize('admin'),routes);
app.get('/session_store',routes);
app.get('/redis_caching',routes);
app.get('/cachemisshit',routes);
async function connectDB(){
    try{
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('connected to database');
    }catch(err){
        console.log(err);
    }
}
connectDB();
connectRedis();
init();
app.listen(3000,(req,res)=>{
   console.log('server is running on port 3000');
})