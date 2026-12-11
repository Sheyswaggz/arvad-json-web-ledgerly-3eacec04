import { FileTextIcon, FolderIcon } from "../../../src/icons/index.js";
import { Tree, type TreeNode } from "../../../src/index.js";
import type { Example } from "../../types.js";

const folder = <FolderIcon />;
const file = <FileTextIcon />;
const FILES: TreeNode[] = [
  {
    id: "jobs",
    label: "Jobs",
    icon: folder,
    children: [
      { id: "jobs-2026", label: "2026", icon: folder, children: [{ id: "j1042", label: "1042 Boiler service.pdf", icon: file }, { id: "j1043", label: "1043 Leak repair.pdf", icon: file }] },
      { id: "jobs-2025", label: "2025", icon: folder, children: [{ id: "j0988", label: "0988 Shop door.pdf", icon: file }] },
    ],
  },
  { id: "quotes", label: "Quotes", icon: folder, children: [{ id: "q2041", label: "Quote 2041.pdf", icon: file }] },
  { id: "terms", label: "Terms of service.pdf", icon: file },
];

export default [
  {
    name: "Folders",
    render: () => <Tree aria-label="Files" items={FILES} selectionMode="single" defaultExpandedKeys={["jobs", "jobs-2026"]} defaultSelectedKeys={["j1043"]} />,
  },
  {
    name: "Loading",
    render: () => <Tree aria-label="Files" items={[]} state="loading" loadingLabel="Loading files" />,
  },
] satisfies Example[];
