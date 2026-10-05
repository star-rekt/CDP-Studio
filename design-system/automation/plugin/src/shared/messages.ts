import type {Draft,Plan} from '../campaign/planner';
import type {ReferenceBoards} from '../campaign/board-measure';
export type Report={pageId:string;created:{nodeId:string;name:string}[];sections?:{nodeId:string;name:string}[];incomplete?:{nodeId:string;name:string}[];warnings:string[];unresolved:string[];status:'built-needs-review'|'partial';};
/** A luminance sample the UI measured for the main thread. Sampling lives in
 *  the UI because only that thread has a canvas to decode a PNG with. */
export type SampleBox={id:string;x:number;y:number;w:number;h:number};
export type SampleResult={id:string;luminance:number;sigma:number};
/** One rebuilt reference board. Reported separately from a campaign Report
 *  because a recreation has no brief, no requirements and nothing unresolved --
 *  it either put the board back or it did not. */
export type RecreatedBoard={campaign:string;pageId:string;requested:number;built:number;totalAssets:number;notes:string[]};
export type UiToMain={type:'ready'}|{type:'generate';draft:Draft;references?:ReferenceBoards[]}|{type:'preflight';draft:Draft}|{type:'settings';token?:string;figmaToken?:string;host:string}|{type:'focus';nodeId:string}|{type:'measureLocal'}|{type:'sampled';id:string;results:SampleResult[]}|{type:'recreate';fileKeys:string[]};
export type MainToUi={type:'init';hasToken:boolean;hasFigmaToken:boolean;host:string}|{type:'token';token:string;figmaToken:string}|{type:'saved';hasToken:boolean;hasFigmaToken:boolean}|{type:'references';groups:ReferenceBoards[]}|{type:'error';message:string}|{type:'progress';message:string}|{type:'preflight';plan:Plan}|{type:'result';report:Report}|{type:'sample';id:string;png:Uint8Array;boxes:SampleBox[]}|{type:'recreated';boards:RecreatedBoard[]};
