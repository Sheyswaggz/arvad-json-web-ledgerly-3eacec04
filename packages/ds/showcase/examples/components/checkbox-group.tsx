import { Checkbox, CheckboxGroup } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Topics",
    render: () => (
      <div className="showcase-stack">
        <CheckboxGroup label="Which topics interest you?" defaultValue={["data", "design"]} description="We'll recommend courses on these topics">
          <Checkbox value="data">Data science</Checkbox>
          <Checkbox value="design">Product design</Checkbox>
          <Checkbox value="business">Business strategy</Checkbox>
          <Checkbox value="languages" isDisabled>
            Languages (coming soon)
          </Checkbox>
        </CheckboxGroup>
        <CheckboxGroup label="Study days" orientation="horizontal" defaultValue={["mon", "wed"]}>
          <Checkbox value="mon">Mon</Checkbox>
          <Checkbox value="tue">Tue</Checkbox>
          <Checkbox value="wed">Wed</Checkbox>
          <Checkbox value="thu">Thu</Checkbox>
          <Checkbox value="fri">Fri</Checkbox>
        </CheckboxGroup>
      </div>
    ),
  },
  {
    name: "Invalid and disabled",
    render: () => (
      <div className="showcase-stack">
        <CheckboxGroup label="Before you submit" isRequired isInvalid errorMessage="Confirm both statements to submit your project.">
          <Checkbox value="own">This is my own work</Checkbox>
          <Checkbox value="cite">I cited every source</Checkbox>
        </CheckboxGroup>
        <CheckboxGroup label="Certificate delivery" isDisabled defaultValue={["email"]}>
          <Checkbox value="email">Email</Checkbox>
          <Checkbox value="post">Printed copy by post</Checkbox>
        </CheckboxGroup>
      </div>
    ),
  },
] satisfies Example[];
