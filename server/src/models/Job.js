import mongoose from 'mongoose';
const jobSchema = new mongoose.Schema({
 customer:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true}, title:{type:String,required:true,trim:true,maxlength:120}, description:{type:String,required:true,maxlength:3000}, category:{type:String,required:true,enum:['education','handicrafts','tailoring','events','home-repair','transport','food'],index:true}, subcategory:{type:String,required:true}, requiredSkills:[String], budget:{type:Number,required:true,min:1}, location:{type:String,required:true}, deadline:{type:Date,required:true}, attachments:[String], status:{type:String,enum:['open','assigned','ongoing','completion_submitted','completed','cancelled'],default:'open',index:true}, assignedProvider:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null}, acceptedApplication:{type:mongoose.Schema.Types.ObjectId,ref:'Application',default:null}, completedAt:Date
},{timestamps:true});
jobSchema.index({category:1,status:1,createdAt:-1});
export default mongoose.model('Job',jobSchema);
