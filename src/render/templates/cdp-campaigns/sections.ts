/** CDP Campaigns' email sections: each CDP email as the template lab cut it
 *  (designs.ts `sections`), drawn as its sections with the designer's notes
 *  left out. CDP's own copy of the section helpers, so taking other
 *  templates out of the app can't touch it. Data only (no drawing). */
import type { EmailPart } from '../../../sheet/types';
import { DESIGNS } from './designs';

const EMAILS = DESIGNS.filter(d => d.format === 'email-body');
/** The section sources (the intro, the secondaries): designs of format
 *  email-section, each one section, named "section:<id>" in a part (their ids
 *  are numbered apart from the emails'). */
const SOURCES = DESIGNS.filter(d => d.format === 'email-section');
export const SOURCE = 'section:';

/** A design (an email, or a "section:" source) by a part's design. */
export const cdpDesign = (design: string) => design.startsWith(SOURCE)
  ? SOURCES.find(d => d.id === design.slice(SOURCE.length)) : EMAILS.find(d => d.id === design);

/** Every design a section can come from: the emails, then the sources. */
export const cdpSectionDesigns = () => [...EMAILS.map(d => d.id), ...SOURCES.map(d => `${SOURCE}${d.id}`)];

/** A CDP design's sections, as the lab cut them (an email's notes included, so
 *  a part's number is its place in the design's own list). */
export const cdpSections = (design: string) => cdpDesign(design)?.sections ?? [];

/** An email's own sections as parts: every one but the notes. */
export const cdpOwnParts = (design: string): EmailPart[] =>
  cdpSections(design).flatMap((s, section) => s.kind === 'notes' ? [] : [{ design, section, key: '' }]);

/** A part's section, if its design still has it. */
export const cdpSectionOf = (p: EmailPart) => cdpSections(p.design)[p.section];

/** The kinds a designer can hide, reorder, restyle and add: everything but the notes. */
export const CDP_OFFERED = ['nav', 'hero', 'copy', 'secondary', 'products', 'section', 'cta', 'footer'] as const;

/** What the designer wrote over an email (its notes section, as the lab read
 *  it): its subject line and preview. */
export function cdpNotes(design: string): { subject?: string; preview?: string } {
  const notes = cdpSections(design).find(s => s.kind === 'notes');
  return { ...(notes?.subject ? { subject: notes.subject } : {}), ...(notes?.preview ? { preview: notes.preview } : {}) };
}
