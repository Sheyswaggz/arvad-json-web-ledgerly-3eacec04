import { TagField } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  { name: "Skills", render: () => <TagField label="Skills" defaultValue={["Plumbing", "Gas safe", "Electrics"]} placeholder="Add a skill" /> },
  { name: "Empty and disabled", render: () => (
      <div className="showcase-row">
        <TagField label="Keywords" />
        <TagField label="Labels" defaultValue={["Urgent"]} isDisabled />
      </div>
    ),
  },
] satisfies Example[];
