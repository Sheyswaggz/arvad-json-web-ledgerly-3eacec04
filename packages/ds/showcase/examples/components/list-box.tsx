import { BookIcon, GraduationCapIcon, TrophyIcon, VideoIcon } from "../../../src/icons/index.js";
import { ListBox, ListBoxItem } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Single selection with descriptions",
    render: () => (
      <div className="showcase-stack">
        <ListBox aria-label="Learning goal" selectionMode="single" defaultSelectedKeys={["career"]}>
          <ListBoxItem id="career" icon={<TrophyIcon />} description="Earn a certificate employers recognise">
            Start a new career
          </ListBoxItem>
          <ListBoxItem id="degree" icon={<GraduationCapIcon />} description="Credit toward an online degree">
            Earn a degree
          </ListBoxItem>
          <ListBoxItem id="skill" icon={<BookIcon />} description="Short courses and guided projects">
            Learn a new skill
          </ListBoxItem>
          <ListBoxItem id="explore" icon={<VideoIcon />} description="Free lectures from top universities" isDisabled>
            Just exploring
          </ListBoxItem>
        </ListBox>
      </div>
    ),
  },
  {
    name: "Multiple selection and states",
    render: () => (
      <div className="showcase-stack">
        <ListBox aria-label="Shipping speed" selectionMode="multiple" defaultSelectedKeys={["standard", "express"]}>
          <ListBoxItem id="rest">Rest</ListBoxItem>
          <ListBoxItem id="hovered" data-ds-state="hovered">
            Hovered
          </ListBoxItem>
          <ListBoxItem id="pressed" data-ds-state="pressed">
            Pressed
          </ListBoxItem>
          <ListBoxItem id="focus" data-ds-state="focusVisible">
            Focused
          </ListBoxItem>
          <ListBoxItem id="standard" description="Arrives in 5–7 business days">
            Standard (selected)
          </ListBoxItem>
          <ListBoxItem id="express" data-ds-state="hovered" description="Arrives tomorrow · $12.99">
            Express (selected, hovered)
          </ListBoxItem>
        </ListBox>
      </div>
    ),
  },
  {
    name: "Some options with an icon: a reserved column",
    render: () => (
      <div className="showcase-stack">
        <ListBox aria-label="Sort by" selectionMode="single" leadingColumn="icon" defaultSelectedKeys={["recent"]}>
          <ListBoxItem id="recent" icon={<VideoIcon />}>
            Most recent
          </ListBoxItem>
          <ListBoxItem id="popular">Most popular</ListBoxItem>
          <ListBoxItem id="rated" icon={<TrophyIcon />}>
            Highest rated
          </ListBoxItem>
          <ListBoxItem id="title">Title, A to Z</ListBoxItem>
        </ListBox>
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <div className="showcase-stack">
        <ListBox aria-label="Learning goal" state="loading" loadingLabel="Loading learning goals" loadingIcon loadingDescription loadingRows={4} />
      </div>
    ),
  },
] satisfies Example[];
