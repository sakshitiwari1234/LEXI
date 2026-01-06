const jwt = require("jsonwebtoken");


module.exports = function requireAuth(req,res,next) {
    const auth = req.headers.authorization || "" ;
    const parts = auth.split(" ");

    if(parts.length !== 2 || parts[0] != "Bearer" || !parts[1]){
        return res.status(401).json({message : "Missing authorization token , no toke found in backend"});

    }   
    
    try{
        const payload = jwt.verify([parts[1] , process.env.JWT_SECRET]);
        req.user = payload;
        return next();
    } catch(err) {
        return res.status(401).json({message : "Invalid or expired token"});
    }
};


