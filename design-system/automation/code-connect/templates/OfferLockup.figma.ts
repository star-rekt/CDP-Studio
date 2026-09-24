// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2533
// source=design-system/automation/runtime/components.ts
// component=OfferLockup
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getBoolean("Show prefix")
const p1 = instance.getBoolean("Show qualifier")
const p2 = instance.getBoolean("Show emphasis")
const p3 = instance.getEnum("Layout", {"Stacked": "Stacked", "Inline": "Inline"})
const p4 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
const c0 = instance.findInstance("Prefix")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Amount")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Suffix")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
const c3 = instance.findInstance("Offer emphasis")
const s3 = c3 && c3.type === 'INSTANCE' ? c3.executeTemplate().example : undefined
const c4 = instance.findInstance("Qualifier")
const s4 = c4 && c4.type === 'INSTANCE' ? c4.executeTemplate().example : undefined
export default {
  example: figma.code`OfferLockup({
    "Show prefix": ${p0 ? 'true' : 'false'},
    "Show qualifier": ${p1 ? 'true' : 'false'},
    "Show emphasis": ${p2 ? 'true' : 'false'},
    "Layout": ${JSON.stringify(p3)},
    "Tone": ${JSON.stringify(p4)}
  }, {
    ${s0 ? figma.code`"Prefix": ${s0},` : ''}
    ${s1 ? figma.code`"Amount": ${s1},` : ''}
    ${s2 ? figma.code`"Suffix": ${s2},` : ''}
    ${s3 ? figma.code`"Offer emphasis": ${s3},` : ''}
    ${s4 ? figma.code`"Qualifier": ${s4},` : ''}
  })`,
  id: "sac-offerlockup",
  imports: ["import { OfferLockup } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
