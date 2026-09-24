// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2768
// source=design-system/automation/runtime/components.ts
// component=PromoMessage
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getBoolean("Show urgency")
const p1 = instance.getBoolean("Show support")
const p2 = instance.getBoolean("Show coupon")
const p3 = instance.getBoolean("Show dates")
const p4 = instance.getBoolean("Show CTA")
const p5 = instance.getEnum("Align", {"Left": "Left", "Center": "Center"})
const p6 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
const c0 = instance.findInstance("Urgency")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Offer")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Support")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
const c3 = instance.findInstance("Coupon")
const s3 = c3 && c3.type === 'INSTANCE' ? c3.executeTemplate().example : undefined
const c4 = instance.findInstance("Dates")
const s4 = c4 && c4.type === 'INSTANCE' ? c4.executeTemplate().example : undefined
const c5 = instance.findInstance("CTA")
const s5 = c5 && c5.type === 'INSTANCE' ? c5.executeTemplate().example : undefined
export default {
  example: figma.code`PromoMessage({
    "Show urgency": ${p0 ? 'true' : 'false'},
    "Show support": ${p1 ? 'true' : 'false'},
    "Show coupon": ${p2 ? 'true' : 'false'},
    "Show dates": ${p3 ? 'true' : 'false'},
    "Show CTA": ${p4 ? 'true' : 'false'},
    "Align": ${JSON.stringify(p5)},
    "Tone": ${JSON.stringify(p6)}
  }, {
    ${s0 ? figma.code`"Urgency": ${s0},` : ''}
    ${s1 ? figma.code`"Offer": ${s1},` : ''}
    ${s2 ? figma.code`"Support": ${s2},` : ''}
    ${s3 ? figma.code`"Coupon": ${s3},` : ''}
    ${s4 ? figma.code`"Dates": ${s4},` : ''}
    ${s5 ? figma.code`"CTA": ${s5},` : ''}
  })`,
  id: "sac-promomessage",
  imports: ["import { PromoMessage } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
