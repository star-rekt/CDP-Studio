// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-12487
// source=design-system/automation/runtime/components.ts
// component=ChannelEmailSequence
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getBoolean("Show Module A")
const p1 = instance.getEnum("Send", {"Launch": "Launch", "Sustain": "Sustain", "EndsTomorrow": "EndsTomorrow", "EndsToday": "EndsToday", "FinalHours": "FinalHours"})
const c0 = instance.findInstance("Hero")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Module A")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Module B")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
export default {
  example: figma.code`ChannelEmailSequence({
    "Show Module A": ${p0 ? 'true' : 'false'},
    "Send": ${JSON.stringify(p1)}
  }, {
    ${s0 ? figma.code`"Hero": ${s0},` : ''}
    ${s1 ? figma.code`"Module A": ${s1},` : ''}
    ${s2 ? figma.code`"Module B": ${s2},` : ''}
  })`,
  id: "sac-channelemailsequence",
  imports: ["import { ChannelEmailSequence } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
