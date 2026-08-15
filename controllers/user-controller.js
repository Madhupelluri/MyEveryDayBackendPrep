const crypto = require("crypto");
const express = require('express');
// const { student, session } = require('../model/UserModel');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const cookieParser = require("cookie-parser");
const redis=require('redis');
const {connectRedis,client}=require('../config/redis-db');
const session =require('express-session')
const app = express();
app.use(express.json()); // Ensure you parse JSON bodies
app.use(cookieParser());
app.use(cors()); // Since you removed credentials:true in frontend, this default is fine for headers
const { student}=require('../model/UserModel');
const { asyncWrapProviders } = require("async_hooks");

const createStudent = async (req, res) => {
    const { name, age, email } = req.body;
    try {
        const newStudent = new student({ name, age, email });
        await newStudent.save();
        res.send({ message: "user created successfully", body: req.body });
    } catch (err) {
        res.send({ error: err.message });
    }
}

const getStudents = async (req, res) => {
    try {
        const students = await student.find();
        res.send({ message: "users fetched successfully", body: students });
    } catch (err) {
        res.send({ error: err.message });
    }
}

const updateStudent = async (req, res) => {
    try {
        const studentData = await student.findByIdAndUpdate(req.params.id, req.body, { returnDocument:"after", runValidators: true });
        if (!studentData) return res.status(404).send({ message: "Student not found" });
        res.status(200).send({ message: "Student updated successfully", body: studentData });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
};

const patchStudent = async (req, res) => {
    try {
        const name=req.body.name;
        const studentData = await student.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
        if (!studentData) return res.status(404).send({ message: "Student not found" });
        await client.del(`${name}`);
        res.status(200).send({ message: "Student updated successfully", body: studentData });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
};

const deleteStudent = async (req, res) => {
    try {
        const studentData = await student.findByIdAndDelete(req.params.id);
        if (!studentData) return res.status(404).send({ message: "Student not found" });
        res.status(200).send({ message: "Student deleted successfully", body: studentData });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
}

const loginStudent = async (req, res) => {
    const secretKey = "madhusudhan";
    const refreshSecretKey = "refreshsecret";
    const userName = req.body.name;
    const role = req.body.role;
    try {
        const user = await student.findOne({ name: userName });
        if (!user) return res.status(404).send({ message: "User not found" })
        const userToken = jwt.sign({ name: user.name, role: role }, secretKey, { expiresIn: "10s" });
        const refreshToken = jwt.sign({ name: user.name, role: role }, refreshSecretKey, { expiresIn: "1h" });
        const sessionId=crypto.randomUUID();
        const sessionToken = userToken;
        await session.create({
            userId: user._id,
            sessionToken: sessionToken,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000)
        });
        // Set cookies (optional if using headers, but good for backup)
        res.cookie("accessToken", userToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 10 * 1000 });
        res.cookie("refreshToken", refreshToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 60 * 60 * 1000 });
        // const redisData=await client.get("name");
        // FIX: Send tokens in the response body so frontend can access them
        res.send({
            message: "login successful",
            body: user,
            token: userToken,
            refreshToken: refreshToken
        });
    } catch (err) {
        res.status(500).send({ error: err.message });
    }
};

const profile = async (req, res) => {
    const secretKey = "madhusudhan";
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: "Authorization header missing" });
    
    const token = authHeader.split(" ")[1];
    try {
        const result = jwt.verify(token, secretKey);
        res.json({ message: "Token verified", user: result });
    } catch (error) {
        res.status(401).json({ message: "Invalid or expired token" });
    }
};

const refresh = async (req, res) => {
    const refreshSecretKey = "refreshsecret";
    const secretKey = "madhusudhan";
    const authHeader = req.headers.authorization;
    
    if (!authHeader) return res.status(401).json({ message: "Authorization header missing" });
    
    try {
        // FIX: Removed the duplicate req.body.refreshToken extraction
        const tokenToVerify = authHeader.split(" ")[1];
        const decode = jwt.verify(tokenToVerify, refreshSecretKey);
        
        const newToken = jwt.sign({ name: decode.name }, secretKey, { expiresIn: "10s" });
        res.json({ message: "Token refreshed", token: newToken });
    } catch (err) {
        res.status(401).json({ message: "Invalid or expired refresh token" });
    }
}

// FIX: Added basic token verification to protect these routes
const authorizeUser = async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: "Unauthorized" });
    
    try {
        jwt.verify(authHeader.split(" ")[1], "madhusudhan");
        res.send({ message: "Authorized user" });
    } catch (error) {
        res.status(401).json({ message: "Invalid token" });
    }
}

const api = async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: "Unauthorized" });
    
    try {
        jwt.verify(authHeader.split(" ")[1], "madhusudhan");
        res.send({ message: "API endpoint accessed successfully" });
    } catch (error) {
        res.status(401).json({ message: "Invalid token" });
    }
}
const session_store = async (req, res) => {
    const session_id = crypto.randomUUID();
    req.session.sessionToken=session_id;
    req.session.expiresAt=new Date(Date.now() + 60 * 60 * 1000);
    // res.cookie("session_id", session_id, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 10 * 1000 });
    res.send({ message: 'session stored', session_id });
}
const redis_caching = async (req, res) => {
    try {
        const head = req.headers.authorization;

        if (!head) {
            return res.status(401).send({
                message: "No authorization header found!"
            });
        }
        const token = head.split(" ")[1];
        console.log(token);
        await client.set("madhu","sudhan")
        const redis_data = await client.get(`${token}`);
        if (redis_data) {
            return res.send({
                data: redis_data
            });
        }
        return res.send({
            message: "Oops :( cache miss!"
        });

    } catch (err) {
        return res.status(500).send({
            errorMessage: err.message
        });
    }
};
const cachemisshit=async (req,res)=>{
    const authHeader=req.headers.authorization;
    try{
    if(!authHeader){
        return res.send({
            message:"auhtorie header is missing!"
        })
    }
    const data=authHeader.split(" ")[1];
    if(!data){
        return res.send({
            message:"header data not found!"
        })
    }
const key = `${data}`;
const redisCheck = await client.get(key);
if (redisCheck) {
    return res.send({
        message: "cache hit!",
        data: redisCheck
    });
}
console.log("cache miss");
const ans = await student.find({ name: data });
if (ans.length > 0) {
    await client.set(key,`sudhan`);
    return res.send({
        message: "data found in DB"
    });
}
return res.send({
    message: "data not found in DB too!"
});
}catch(err){
res.send({
    errorMessage:err.message
})
}
}
module.exports = { createStudent, getStudents, updateStudent, deleteStudent,
     patchStudent, loginStudent, profile, refresh, authorizeUser, api ,session_store,redis_caching,cachemisshit};