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

/** Published keys for the installed masters, so a subscribed file can import them
 *  without the Blake- Examples source page being present. */
export const FINISHED_KEYS:Record<string,string>={
 'Copy/Collage':'f17d821652c6b8a98479f49625828ed8ea1a5c4d',
 'Copy/Display':'6c828b37adf1620409069c76d23999110530fd5d',
 'Copy/Ticket':'d5e833c93327896418bfb42c940e06417d9243f9',
 'Background/Collage':'70b321ac764ff60bad505b235421557ff40919fd',
 'Background/Photo':'2d08d0633a6e55c1d2e4479c53b7b2e1eff2bfc6',
 'Background/Ticket':'baedd4ff9c5e91ee855f3566b8dea06639e9446e',
 'Photo/Collage1':'346fc29960139c86f08e1d693d3d837d273b60e1',
 'Photo/Collage2':'09295b74fb1a3e8435c67b92a901a682b74f9cb0',
 'Photo/Collage3':'15cc528c077f41af74854e6d83892695fe43fb1d',
 'Photo/Collage4':'c0c902e12f64e159db59d522569e2a736b07728e',
 'Brand/Signature':'6df80254346a90374742333e123c8836fcf033b7',
 'Texture/Chalkboard':'390ec35ebe43cf608ce57db1ba4bcc9cad924b20',
 'Texture/Halftone':'4b8a75af2a1ff1e1ad742ff5f05bb830e4b22520',
 'Texture/Grunge':'90ed5e1d7627c02884f0410d5597c139477d28c4',
 'Texture/Topo':'3cb35ee913a346f18257c6807fc861fe5b9754e5',
 'Category/Compact':'8128e5d71037e131ef15772e41eb4b1cadd2fc7f',
 'Category/Men':'53d9542fa5b4f495f3fe88e51e31dadb9285456d',
 'Category/Women':'019a6f71773f44d392825985800061948c3d61fe',
 'Category/Footwear':'7a3006f772c8bd7fe4cb26a84adfea7dbe87b1dd',
 'Category/Camp':'d73d3dcb5222309d79ba7ec4a7705614b3227f0b',
 'Category/Ski':'d894a27ca0540cd446fba3c334933e78435a668b',
 'Category/Snowboard':'9bffaf6d296bd4221686bf7cea3806a14f73f312',
 'Brand/Photo':'65459ff67b1e933bb9846c596e7084879bfa3b37',
 'Brand/Split':'b1a5823fa0fda2f543accfcb3e66ddd03fb9a886',
 'Site/GT':'4951ac76bdba3d555a5dc6e7f8a029552ded92bf',
 'Site/CB':'3d25743bf68379c201e89a31c96c5081a53e4c94',
 'Home/Desktop':'6d34add5f665d7a95aa77c7b57e61d07319e6456',
 'Home/Mobile':'0657ee418189a550492775fc45463ac8a9b41c97',
};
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
