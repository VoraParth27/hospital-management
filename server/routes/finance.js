// server/routes/finance.js — COMPLETE INTEGRATED
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');

function getInvoice(){
  if(mongoose.models.Invoice) return mongoose.models.Invoice;
  return mongoose.model('Invoice',new mongoose.Schema({
    invoiceNumber:String,patientName:String,doctorName:String,specialty:String,
    items:Array,subtotal:{type:Number,default:0},taxAmount:{type:Number,default:0},
    totalAmount:{type:Number,default:0},paidAmount:{type:Number,default:0},
    dueAmount:{type:Number,default:0},status:{type:String,default:'pending'},
    paymentMethod:String,notes:String,
  },{strict:false,timestamps:true}));
}

const { protect, authorize } = require('../middleware/lightAuth');

// A patient's own bills — matched by name (invoices don't carry a linked
// patient id, only patientName as free text, since they can be created for
// walk-ins by reception before/without a patient account existing).
router.get('/invoices/my', protect, async(req,res)=>{
  try{
    const User = require('../models/User');
    const me = await User.findById(req.user.id).lean();
    if(!me) return res.status(404).json({success:false,message:'Not found'});
    const invoices = await getInvoice().find({ patientName: me.name }).sort({createdAt:-1}).lean();
    res.json({success:true,invoices});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// GET /finance/overview
router.get('/overview', protect, authorize('admin','receptionist'), async(req,res)=>{
  try{
    const Invoice=getInvoice();
    const {from,to}=req.query;
    const match={};
    if(from||to){
      match.createdAt={};
      if(from) match.createdAt.$gte=new Date(from);
      if(to)   match.createdAt.$lte=new Date(new Date(to).setHours(23,59,59,999));
    }
    const [invoices,doctorStats]=await Promise.all([
      Invoice.find(match).lean(),
      Invoice.aggregate([
        {$match:match},
        {$group:{_id:'$doctorName',specialty:{$first:'$specialty'},count:{$sum:1},
          totalBilled:{$sum:'$totalAmount'},totalCollected:{$sum:'$paidAmount'},totalPending:{$sum:'$dueAmount'}}},
        {$sort:{totalBilled:-1}},
      ]),
    ]);
    const totalRevenue   =invoices.reduce((s,i)=>s+(i.totalAmount||0),0);
    const totalCollected =invoices.reduce((s,i)=>s+(i.paidAmount||0),0);
    const totalPending   =invoices.reduce((s,i)=>s+(i.dueAmount||0),0);
    const paidCount      =invoices.filter(i=>['paid','fully paid'].includes((i.status||'').toLowerCase())).length;
    const pendingCount   =invoices.filter(i=>['pending','partial'].includes((i.status||'').toLowerCase())).length;
    const monthlyMap={};
    for(const inv of invoices){
      const m=new Date(inv.createdAt).toISOString().slice(0,7);
      if(!monthlyMap[m]) monthlyMap[m]={month:m,billed:0,collected:0,pending:0,count:0};
      monthlyMap[m].billed+=inv.totalAmount||0;
      monthlyMap[m].collected+=inv.paidAmount||0;
      monthlyMap[m].pending+=inv.dueAmount||0;
      monthlyMap[m].count++;
    }
    res.json({success:true,
      overview:{totalRevenue,totalCollected,totalPending,invoiceCount:invoices.length,paidCount,pendingCount},
      doctorStats,monthlyData:Object.values(monthlyMap).sort((a,b)=>a.month.localeCompare(b.month)),
    });
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// GET /finance/invoices
router.get('/invoices', protect, authorize('admin','receptionist'), async(req,res)=>{
  try{
    const Invoice=getInvoice();
    const {page=1,limit=20,status,search,from,to}=req.query;
    const q={};
    if(status&&status!=='all') q.status=status;
    if(search) q.$or=[
      {invoiceNumber:{$regex:search,$options:'i'}},
      {patientName:{$regex:search,$options:'i'}},
      {doctorName:{$regex:search,$options:'i'}},
    ];
    if(from||to){
      q.createdAt={};
      if(from) q.createdAt.$gte=new Date(from);
      if(to)   q.createdAt.$lte=new Date(new Date(to).setHours(23,59,59,999));
    }
    const skip=(Number(page)-1)*Number(limit);
    const [invoices,total]=await Promise.all([
      Invoice.find(q).skip(skip).limit(Number(limit)).sort({createdAt:-1}).lean(),
      Invoice.countDocuments(q),
    ]);
    res.json({success:true,invoices,total,pages:Math.ceil(total/Number(limit))});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// GET /finance/invoices/:id
router.get('/invoices/:id', protect, authorize('admin','receptionist'), async(req,res)=>{
  try{
    const inv=await getInvoice().findById(req.params.id).lean();
    if(!inv) return res.status(404).json({success:false,message:'Not found'});
    res.json({success:true,invoice:inv});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// POST /finance/invoices
router.post('/invoices', protect, authorize('admin','receptionist'), async(req,res)=>{
  try{
    const inv=await getInvoice().create(req.body);
    res.status(201).json({success:true,invoice:inv});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// PUT /finance/invoices/:id
router.put('/invoices/:id', protect, authorize('admin','receptionist'), async(req,res)=>{
  try{
    const inv=await getInvoice().findByIdAndUpdate(req.params.id,req.body,{new:true});
    if(!inv) return res.status(404).json({success:false,message:'Not found'});
    res.json({success:true,invoice:inv});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// DELETE /finance/invoices/:id
router.delete('/invoices/:id', protect, authorize('admin'), async(req,res)=>{
  try{
    await getInvoice().findByIdAndDelete(req.params.id);
    res.json({success:true,message:'Deleted'});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

module.exports=router;
