const jwt = require('jsonwebtoken');
const {client}=require('../config/redis-db');
const authorize = (role) => {
    return (req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({
                message: "Authorization header missing"
            });
        }
        const token = authHeader.split(" ")[1];
        try {
            const secretKey = "madhusudhan";
            const decoded = jwt.verify(
                token,
                secretKey
            );
            if (decoded.role !== role) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }
            req.user = decoded;
            next();
        } catch (err) {
            return res.status(401).json({
                message: "Invalid token"
            });
        }
    };
};
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({
            message: "Authorization header missing"
        });
    }
    const token = authHeader.split(" ")[1];
    try {
        const secretKey = "madhusudhan";
        const decoded = jwt.verify(token, secretKey);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }
};
const ratelimiter=async(req,res,next)=>{
    const key=`rateLimit:${req.ip}`;
    const count=await client.incr(key);
    if(count == 1){
        await client.expire(key,60)
        }
        else if(count > 10){
            return res.status(429).send({
                message:" Oops ! too many requests!"
            })
        }
        next();
    }
module.exports = { authorize ,authenticate,ratelimiter};