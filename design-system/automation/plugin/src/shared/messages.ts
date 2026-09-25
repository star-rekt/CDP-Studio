import type {Draft,Plan} from '../campaign/planner';
export type Report={pageId:string;created:{nodeId:string;name:string}[];sections?:{nodeId:string;name:string}[];incomplete?:{nodeId:string;name:string}[];warnings:string[];unresolved:string[];status:'built-needs-review'|'partial';};
export type UiToMain={type:'ready'}|{type:'image-preview';imageId:string}|{type:'generate';draft:Draft}|{type:'preflight';draft:Draft}|{type:'settings';token?:string;host:string}|{type:'focus';nodeId:string};
export type MainToUi={type:'init';hasToken:boolean;host:string}|{type:'image-preview';imageId:string;data:string}|{type:'token';token:string}|{type:'saved';hasToken:boolean}|{type:'error';message:string}|{type:'progress';message:string}|{type:'preflight';plan:Plan}|{type:'result';report:Report};
