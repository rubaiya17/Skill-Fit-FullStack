import mongoose from 'mongoose';
const schema=new mongoose.Schema({job:{type:mongoose.Schema.Types.ObjectId,ref:'Job',required:true,index:true},provider:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},message:{type:String,default:'',maxlength:1000}, proposedBudget:{type:Number,min:0},status:{type:String,enum:['pending','accepted','rejected','withdrawn'],default:'pending'}},{timestamps:true});
schema.index({job:1,provider:1},{unique:true});
export default mongoose.model('Application',schema);
