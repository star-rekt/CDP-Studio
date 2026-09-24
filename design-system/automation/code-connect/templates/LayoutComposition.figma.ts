// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-4406
// source=design-system/automation/runtime/components.ts
// component=LayoutComposition
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Direction", {"Collage": "Collage", "PhotoLed": "PhotoLed", "GraphicLed": "GraphicLed"})
const p1 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
const c0 = instance.findInstance("Message")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Image")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Pointer")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
export default {
  example: figma.code`LayoutComposition({
    "Direction": ${JSON.stringify(p0)},
    "Tone": ${JSON.stringify(p1)}
  }, {
    ${s0 ? figma.code`"Message": ${s0},` : ''}
    ${s1 ? figma.code`"Image": ${s1},` : ''}
    ${s2 ? figma.code`"Pointer": ${s2},` : ''}
  })`,
  id: "sac-layoutcomposition",
  imports: ["import { LayoutComposition } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
