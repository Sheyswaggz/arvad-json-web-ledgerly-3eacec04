import { Button, Sheet } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Download options",
    render: () => (
      <div className="showcase-stack">
        <Sheet
          frame="inline"
          title="Download this lecture"
          description="Watch it offline in the app for 30 days."
          actions={
            <>
              <Button>Download in HD (420 MB)</Button>
              <Button emphasis="text">Not now</Button>
            </>
          }
        />
      </div>
    ),
  },
  {
    name: "Share",
    render: () => (
      <Sheet
        frame="inline"
        title="Share your certificate"
        description="Anyone with the link can verify it."
        actions={
          <>
            <Button>Copy link</Button>
            <Button emphasis="text">Cancel</Button>
          </>
        }
      />
    ),
  },
] satisfies Example[];
