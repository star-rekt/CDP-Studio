/** Classify the primary promotion, not a discount mentioned in a later email. */
export function campaignSupport(brief:string):{supported:boolean;kind:string;message:string}{
 const clean=brief.replace(/\*\*/g,'').replace(/^\s*#{1,6}\s*/gm,'').replace(/\r/g,'');
 const declared=clean.match(/^\s*Sale Type\s*(?::[ \t]*(.+)|\n\s*([^\n]+))/im);
 const candidate=(declared?.[1]??declared?.[2]??'').trim();
 const saleType=/^(Offer|Code|Dates|Categories|Brands|Sale Name|Site Assets)\s*:?$/i.test(candidate)?'':candidate;
 const spend=/spend\s*(?:&|and|\/)\s*save/i.test(saleType)||(!saleType&&/spend\s*\$\s*\d[\d,.]*\s*[,—–-]?\s*save\s*\$\s*\d/i.test(clean));
 if(spend)return {supported:false,kind:'Spend & Save',message:'Spend & Save is not supported by this version. The current renderer supports percentage Bump campaigns with a coupon code. A spend threshold and dollar saving cannot be entered as a percentage offer. No artwork will be created.'};
 if(saleType&&!/\bbump\b/i.test(saleType))return {supported:false,kind:saleType,message:`${saleType} is not supported by this version. The current renderer supports percentage Bump campaigns with a coupon code. No artwork will be created.`};
 return {supported:true,kind:'Bump',message:''};
}
