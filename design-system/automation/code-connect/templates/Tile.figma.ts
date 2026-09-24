// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-3158
// source=design-system/automation/runtime/components.ts
// component=Tile
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Label")
const p1 = instance.getString("Support")
const p2 = instance.getBoolean("Show support")
const p3 = instance.getEnum("Kind", {"Category": "Category", "Brand": "Brand", "Product": "Product"})
const p4 = instance.getEnum("Treatment", {"Photo": "Photo", "AssetSlot": "AssetSlot", "Dark": "Dark"})
const c0 = instance.findInstance("Visual")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
export default {
  example: figma.code`Tile({
    "Label": ${JSON.stringify(p0)},
    "Support": ${JSON.stringify(p1)},
    "Show support": ${p2 ? 'true' : 'false'},
    "Kind": ${JSON.stringify(p3)},
    "Treatment": ${JSON.stringify(p4)}
  }, {
    ${s0 ? figma.code`"Visual": ${s0},` : ''}
  })`,
  id: "sac-tile",
  imports: ["import { Tile } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
