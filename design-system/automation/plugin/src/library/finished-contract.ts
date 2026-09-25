export type FinishedSource={id:string;type:'FRAME'|'GROUP'|'RECTANGLE';roles?:Record<string,string[]>;paintOnly?:boolean};
export const FINISHED_PAGE='SAC Library / Finished compositions v1';
export const FINISHED_SOURCES:Record<string,FinishedSource>={
 'Copy/Collage':{id:'284:5939',type:'GROUP',roles:{offer:['284:5940'],coupon:['284:5941'],cta:['284:5943'],urgency:['284:5944']}},
 'Copy/Display':{id:'284:6390',type:'GROUP',roles:{offer:['284:6394'],coupon:['284:6395'],prefix:['284:6396'],urgency:['284:6399']}},
 'Copy/Ticket':{id:'290:6621',type:'GROUP',roles:{offer:['290:6628'],coupon:['290:6630'],cta:['290:6631']}},
 'Background/Collage':{id:'284:5932',type:'FRAME',paintOnly:true},
 'Background/Photo':{id:'284:6349',type:'FRAME',paintOnly:true},
 'Background/Ticket':{id:'290:6620',type:'FRAME',paintOnly:true},
 'Photo/Collage1':{id:'284:5935',type:'RECTANGLE'},
 'Photo/Collage2':{id:'284:5936',type:'RECTANGLE'},
 'Photo/Collage3':{id:'284:5937',type:'RECTANGLE'},
 'Photo/Collage4':{id:'284:5938',type:'RECTANGLE'},
 'Brand/Signature':{id:'284:6350',type:'GROUP'},
 'Texture/Chalkboard':{id:'290:6414',type:'FRAME'},
 'Texture/Halftone':{id:'290:6419',type:'FRAME'},
 'Texture/Grunge':{id:'290:6421',type:'FRAME'},
 'Texture/Topo':{id:'290:6423',type:'FRAME'},
 'Category/Compact':{id:'280:3327',type:'GROUP',roles:{title:['280:3332'],offer:['280:3333'],image:['280:3329']}},
 'Category/Men':{id:'284:3715',type:'FRAME',roles:{title:['284:3724'],offer:['284:3728'],prefix:['284:3729'],secondary:['284:3730'],cta:['284:3721'],image:['284:3717','284:3718']}},
 'Category/Women':{id:'284:3731',type:'FRAME',roles:{title:['284:3737'],offer:['284:3741'],prefix:['284:3742'],secondary:['284:3743'],cta:['284:3734'],image:['284:3744','284:3745']}},
 'Category/Footwear':{id:'284:3748',type:'FRAME',roles:{title:['284:3754'],offer:['284:3758'],prefix:['284:3759'],secondary:['284:3760'],cta:['284:3751'],image:['284:3761','284:3762']}},
 'Category/Camp':{id:'284:3763',type:'FRAME',roles:{title:['284:3769'],offer:['284:3773'],prefix:['284:3774'],secondary:['284:3775'],cta:['284:3766'],image:['284:3776','284:3777']}},
 'Category/Ski':{id:'284:3778',type:'FRAME',roles:{title:['284:3784'],offer:['284:3788'],prefix:['284:3789'],secondary:['284:3790'],cta:['284:3781'],image:['284:3791','284:3792']}},
 'Category/Snowboard':{id:'284:3793',type:'FRAME',roles:{title:['284:3799'],offer:['284:3803'],prefix:['284:3804'],secondary:['284:3805'],cta:['284:3796'],image:['284:3806','284:3807']}},
 'Category/BrushPhoto':{id:'284:3534',type:'FRAME',roles:{amount:['284:3538'],prefix:['284:3542'],title:['284:3548'],cta:['284:3550']}},
 'Brand/Photo':{id:'284:3690',type:'FRAME',roles:{offer:['284:3692'],cta:['284:3694'],logo:['284:3695']}},
 'Brand/Split':{id:'284:3453',type:'FRAME',roles:{offer:['284:3462'],cta:['284:3464'],logo:['284:3465']}},
 'Site/GT':{id:'284:6009',type:'FRAME',roles:{copy:['284:6011']}},
 'Site/CB':{id:'284:6017',type:'FRAME',roles:{copy:['284:6018']}},
 'Home/Desktop':{id:'284:5556',type:'FRAME',roles:{hero:['284:5932'],announcement:['284:5557'],clearance:['284:5646']}},
 'Home/Mobile':{id:'284:5751',type:'FRAME',roles:{hero:['284:5983'],announcement:['284:5752'],clearance:['284:5837']}},
};
export const DIRECTION_NAMES=['Editorial collage','Photo / display offer','Photo / orange ticket'];
export function categorySource(label:string):string|null{
 if(/women/i.test(label)&&!/foot|shoe/i.test(label))return 'Category/Women';
 if(/\bmen|men[’']s/i.test(label)&&!/foot|shoe/i.test(label))return 'Category/Men';
 if(/foot|shoe/i.test(label))return 'Category/Footwear';
 if(/snowboard/i.test(label))return 'Category/Snowboard';
 if(/ski/i.test(label))return 'Category/Ski';
 if(/camp|hike/i.test(label))return 'Category/Camp';
 return null;
}
export function finishedCopy(offer:string,code:string,phase:string){
 return {offer:offer+' OFF',fullOffer:'EXTRA '+offer+' OFF',coupon:'CODE '+code,urgency:/final/i.test(phase)?'FINAL HOURS':/tomorrow|tmr/i.test(phase)?'ENDS TOMORROW':/today|tdy/i.test(phase)?'ENDS TODAY':/sustain|soon/i.test(phase)?'ENDS SOON':'LIMITED TIME',prefix:'EXTRA'};
}
