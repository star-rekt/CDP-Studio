/** Figma can reject with strings or foreign-realm error objects. */
export function errorMessage(error:unknown):string{
 if(typeof error==='string'&&error.trim())return error;
 if(error&&typeof error==='object'&&'message'in error&&typeof error.message==='string')return error.message;
 try{const value=JSON.stringify(error);if(value&&value!=='{}'&&value!=='null')return value;}catch{}
 return error==null?'Unknown error (no detail returned).':String(error);
}
