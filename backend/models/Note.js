const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({
    userId: {
        type:mongoose.Schema.Types.ObjectId,
        ref: "User",
        required:true,
        index:true
    },


    title:{
        type: String,
        required:true
    },
    originalText: {
        type:String,
        required:true  
    }, 
    summary: {
        type : String, 
        required:true  
    },
    
    createdAt: {
        type:Date,
        default:Date.now,
    },
}, {timestamps:true});

noteSchema.index({userId: 1, createdAt: -1});


module.exports = mongoose.model("Note", noteSchema);