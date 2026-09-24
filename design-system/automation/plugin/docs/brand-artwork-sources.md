# Reference artwork provenance

Source: the user-supplied manual campaign board, file `6Bw7kac1iMSRaZLlNnPCeZ`, Page 1. Exported as outlined SVG through Figma; geometry is retained. The renderer applies the SAC ink color for cream/light backgrounds.

| Asset | Source node |
| --- | --- |
| The North Face | 15:2266 |
| Patagonia | 15:2268 |
| Mountain Hardwear | 15:2267 |
| Rab | 64:4436 |

`assets/brands/*.svg` are the source assets. The build generates `src/config/brand-artwork.json`. User-uploaded brand images take precedence.

The corner-step image silhouette is an edge-safe adaptation of the SAC stepped-window treatment. The original shared master is not modified. Photos remain editable native fills; their source component ID is recorded on the generated geometry.
