# Ledgerly components

100 components. 963,036 painted pairs are proven against WCAG 2.2 in every variant, state, surface and colour context (proofs/proofs.json).

## accordion

A stack of sections where each shows and hides its content under a heading.

**appearance** (default `divided`)

- `divided`: sections separated by hairlines (FAQs, settings)
- `contained`: each section in its own bordered box (syllabi, checkout steps)

Lowest text contrast 7.5:1 (APCA Lc -86.3).

Do:

- Use allowsMultipleExpanded when people compare sections
- Keep titles short and scannable: the question or the module name

Don't:

- Don't use an accordion for one section; use a Disclosure
- Don't hide the main content of a page in an accordion

## action-bar

A sticky bottom region with the page's main actions and a price or count summary.

**style** (default `solid`)

- `solid`: a solid bar across the bottom
- `floating`: a floating card above the page
- `inline`: inline at the end of the content

**lead** (default `none`)

- `none`: actions only
- `price`: a price summary beside the actions
- `count`: a selection count beside the actions

**hide-from** (default `never`)

- `never`: shown at every width
- `expanded`: hidden from the expanded breakpoint up, where a side panel holds the actions

**arrange** (default `end`)

- `end`: the actions at the bar's end
- `fill`: one group of controls across the bar, from the page margin to the content edge (a media player on a phone)

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Put the page's one main action last, as a filled button
- Show the total beside checkout actions so people never scroll back

Don't:

- Don't put more than three actions in the bar
- Don't use it on pages without a main action
- Don't leave a group of controls that heads the bar pushed to its end; arrange it to fill the bar

## app-shell

The page frame: skip link, header, navigation by breakpoint, main content, action bar and footer.

Lowest text contrast 4.82:1 (APCA Lc -78.4).

Do:

- Wrap every page in the shell so the skip link, landmarks and navigation are the same everywhere
- Pass the current path on every page

Don't:

- Don't add a second navigation container; the shell picks one per width
- Don't put an h1 in the header; the page owns it

## auth

Sign in, sign up, magic link, one-time code and password reset in one centred card.

**frame** (default `embedded`)

- `embedded`: inside an app shell's content area, from its top
- `page`: a page of its own: the card centred in the viewport

Lowest text contrast 15.07:1 (APCA Lc -95.7).

Do:

- Offer one or two social providers people already use; put the email form below them
- Say where the code or link was sent

Don't:

- Don't ask for the password twice; offer show password instead
- Don't add navigation to the page; the minimal header keeps the task in focus

## avatar

A person's or organisation's picture, or their initials when there is none.

**size** (default `md`)

- `sm`: dense lists and avatar groups in tables
- `md`: the default: comments and list rows
- `lg`: profile cards
- `xl`: profile headers

**shape** (default `circle`)

- `circle`: circular, for people

**placeholder** (default `pulse`)

- `pulse`: a pending avatar pulses

**tone** (default `primary`)

- `primary`: categorical tone 1
- `secondary`: categorical tone 2
- `tertiary`: categorical tone 3
- `info`: categorical tone 4
- `success`: categorical tone 5
- `warning`: categorical tone 6
- `neutral`: categorical tone 7, and organisations

**badgeTone** (default `none`)

- `none`: no badge
- `neutral`: a badge in the neutral fill
- `primary`: a badge in the primary fill (an action, the person's own)
- `info`: a badge in the info fill
- `success`: a badge in the success fill (done, online)
- `warning`: a badge in the warning fill (attention)
- `danger`: a badge in the danger fill (failed, removed)

Lowest text contrast 7.03:1 (APCA Lc -82.5).

Do:

- Always pass the name; it gives the picture its alt text and the initials their tone
- Use the same size for every avatar in a list

Don't:

- Don't set the tone by hand for people; the name picks it so it stays stable
- Don't put text other than initials in an avatar

## avatar-group

A row of overlapping avatars with a count of the rest.

**size** (default `md`)

- `sm`: table cells and dense rows
- `md`: the default
- `lg`: team and cohort headers

**shape** (default `circle`)

- `circle`: circular avatars

Lowest text contrast 7.17:1 (APCA Lc -85.1).

Do:

- Show three to five avatars and let the overflow count the rest
- Give the group a label: Instructors, Study group

Don't:

- Don't use an avatar group when each person needs an action; use a list
- Don't mix sizes in one group

## badge

A count, a short status label or a dot that annotates another element.

**kind** (default `count`)

- `count`: a number: unread messages, items in a cart
- `label`: a one- or two-word status: New, Beta, Sale
- `dot`: presence of something new, without a number

**tone** (default `danger`)

- `neutral`: counts with no urgency
- `primary`: the brand colour: new content
- `danger`: urgent counts and errors
- `success`: complete, available, online
- `warning`: needs attention soon
- `info`: neutral notices

**emphasis** (default `filled`)

- `filled`: a strong fill, for badges on icons and avatars
- `tonal`: a tinted container, for badges beside text

Lowest text contrast 4.51:1 (APCA Lc -76.1).

Do:

- Give every badge a label that says what the number counts: 3 unread messages
- Cap counts with max (99+) so the badge keeps its size

Don't:

- Don't use a badge as a button; it is not interactive
- Don't rely on the tone alone; the label carries the meaning

## banner

A page-level message about the whole product or account, shown under the header.

**tone** (default `info`)

- `info`: news that affects the whole product, such as scheduled maintenance
- `success`: an account-wide change finished, such as a plan upgrade
- `warning`: an account problem coming soon, such as a trial ending
- `danger`: an account problem now, such as a failed payment or an outage
- `brand`: an announcement or offer in the brand colour

Lowest text contrast 7.03:1 (APCA Lc -82.5).

Do:

- Show at most one banner, directly under the site header
- Say what changed and what to do: Your trial ends on 14 March. Add a payment method
- Let people dismiss a banner unless the problem blocks their work

Don't:

- Don't use a banner for a message about one section; use an inline notification
- Don't use a banner to confirm an action someone just took; use a toast

## board

Work items in lanes (stages, people, days) that people move from lane to lane.

Lowest text contrast 5.69:1 (APCA Lc 71.6).

Do:

- Pass onAction so the whole card opens its record; don't add an Open link
- Give a card at most two meta facts (an assignee, a due date that is soon or late) and an emphasis mark only for what is out of the ordinary: urgent, overdue
- Pass onMove only for people who may move cards: they drag a card, or open its Move menu with a right-click, Shift+F10, a long press or the Move button that shows on keyboard focus
- Name each lane after its stage, person or day, so a screen reader says where a card goes

Don't:

- Don't put a pill on every card for a normal priority or status; the lane already says the status
- Don't squeeze lanes below their readable width; past it the row of lanes scrolls, with a fade and scroll buttons at the edge that has more
- Don't hide a lane's card count; it tells people what is off screen

## box

A neutral container: padding, an optional border and corner, in the colours around it.

**padding** (default `none`)

- `none`: no padding
- `sm`: small padding
- `md`: medium padding
- `lg`: large padding
- `xl`: extra-large padding

**border** (default `none`)

- `none`: no border
- `subtle`: a hairline in the quiet border colour
- `strong`: a hairline in the default border colour

**corner** (default `none`)

- `none`: square corners
- `control`: a control's corner radius
- `card`: a card's corner radius

**background** (default `none`)

- `none`: the colours around it
- `raised`: the raised surface colour

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Use Box to group or pad content without changing its colours
- Use Surface when the region needs another colour context

Don't:

- Don't use Box for a card a person acts on; that is Card
- Don't put a border on a box whose content already has one

## breadcrumbs

Shows where the current page sits in the site hierarchy, with links to each level.

Lowest text contrast 5.13:1 (APCA Lc -38.9).

Do:

- Start at the top level and end with the current page
- Use the page titles people see, shortened: Data Science › Python › Week 2

Don't:

- Don't use breadcrumbs as the only navigation
- Don't show breadcrumbs on the home page or on flat sites with one level

## button

Starts an action; the label says what happens.

**emphasis** (default `filled`)

- `filled`: the main action on a surface; one per view
- `outlined`: a secondary action with a visible boundary
- `text`: a tertiary or inline action
- `danger`: a destructive action

**size** (default `md`)

- `sm`: dense toolbars and tables
- `md`: the default
- `lg`: hero and marketing calls to action

**case** (default `sentence`)

- `sentence`: labels as written

Lowest text contrast 4.51:1 (APCA Lc -76.1).

Do:

- Use one filled button per view for the main action
- Write the label as a verb phrase: Save changes, Start course

Don't:

- Don't use Button to navigate to another page; a call to action that goes somewhere is a LinkButton
- Don't disable a submit button to signal errors; show the errors

## button-group

Lays out related actions together: a form's Cancel and Save, a card's actions.

**orientation** (default `horizontal`)

- `horizontal`: buttons in a row that wraps
- `vertical`: full-width buttons in a column

**align** (default `start`)

- `start`: aligned to the start: inline actions
- `end`: aligned to the end: dialog and form footers
- `between`: the first action at the start, the rest at the end

Do:

- Put the main action last in an end-aligned footer, so it sits where the eye finishes
- Name the group when it is not obvious: Lesson actions

Don't:

- Don't put more than one filled button in a group
- Don't group unrelated actions to save space

## calendar

Shows a month and picks a date: a session date, an exam slot, a delivery day.

Lowest text contrast 4.82:1 (APCA Lc -78.4).

Do:

- Mark unavailable dates with isDateUnavailable so they are announced and struck through
- Start on the month that holds the likely date, not always today

Don't:

- Don't use a calendar for a birth date; three text fields or a date field are faster
- Don't hide today; it orients the user

## card

A summary of one item (a course, a product, an article) that can link to its page.

**appearance** (default `outlined`)

- `outlined`: a hairline border on the surface

**layout** (default `stacked`)

- `stacked`: media above the text
- `split`: media beside the text, for wide list rows

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Give a linked card an href; the whole card becomes one link named by its title
- Keep cards in a grid the same layout so their titles line up

Don't:

- Don't put buttons or links inside a pressable card; nested controls cannot be reached
- Don't mix card appearances; the system offers one

## carousel

A set of slides shown one at a time, moved with Previous and Next.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Name the carousel after what it shows ("Photos of the finished kitchen")
- Keep each slide's own text and image alternative complete

Don't:

- Don't advance slides automatically
- Don't put the only copy of important information on a later slide

## chart

A few numbers drawn as bars, lines or a donut, with the same numbers in a table.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Say what the chart shows in its label, with the period ("Jobs per month, 2026")
- Keep to a few series; past five, a table reads better

Don't:

- Don't rely on colour alone to tell series apart; the legend and the table name them
- Don't use a donut for more than five parts or for values that change over time

## checkbox

Turns one option on or off, alone or as one of several independent choices.

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Write the label as the thing that becomes true: Email me when grades are posted
- Use a mixed box for a parent whose children are partly selected

Don't:

- Don't use a checkbox for an action that applies at once; use a switch
- Don't phrase the label as a negative: Don't send reminders

## checkbox-group

Picks any number of options from a short list: topics to follow, days of the week.

Do:

- Name the group with a legend that asks the question: Which topics interest you?
- Order options logically: by frequency, sequence or alphabet

Don't:

- Don't use a group when only one answer is allowed; use a radio group
- Don't nest groups more than one level deep

## code-field

Takes a short one-time code, such as the 6-digit code from a verification email.

**appearance** (default `outlined`)

- `outlined`: bordered cells

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Say where the code was sent in the description: We sent a code to a•••@example.com
- Accept a pasted code and fill every cell at once

Don't:

- Don't split the code across several inputs; one input keeps paste and autofill working
- Don't submit the moment the last digit lands if the user may still be checking it

## combo-box

Picks one option from a long list by typing to filter it: university, skill, city.

Do:

- Use a combo box when the list is too long to scan: more than about 15 options
- Match anywhere in the option, not only its start: 'science' finds Data science

Don't:

- Don't use a combo box for free text with no list; use a text field
- Don't clear what the user typed when nothing matches; say that nothing matches

## command-palette

A modal search over pages and actions, opened from the keyboard. Status: beta.

**frame** (default `overlay`)

- `overlay`: in a modal layer over the page, fixed to the viewport
- `inline`: in the page flow with its scrim, for documentation previews

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Show recent items before the person types, so the palette is useful at once
- Group results by kind: Courses, Pages, Actions
- Open it with ⌘K / Ctrl+K and with a visible search button

Don't:

- Don't make the palette the only way to reach a feature
- Don't put destructive actions in the palette without a confirmation

## container

Holds page content inside the page margins.

**width** (default `app`)

- `content`: the reading width: articles, forms, course text
- `app`: the app width: dashboards, catalogues, page headers
- `full`: no maximum: full-bleed bands

**margin** (default `page`)

- `page`: side margins that step up from compact to wide viewports
- `none`: no side margins (full-bleed media)

**spacing** (default `none`)

- `none`: no vertical padding
- `inset`: a slim strip's padding: a notice band under the header, its words on the page margins
- `section`: the minimum section padding above and below

Do:

- Wrap each page region (header, main, footer) in a Container so their edges line up
- Put full-bleed media outside the Container, or use margin none
- Put a full-width notice band's words in a Container with spacing inset inside a Surface with padding none, so they start where the page does

Don't:

- Don't add your own side padding inside a Container
- Don't nest Containers; the margins would add up

## context-menu

The actions for an element, opened by right-click, long-press, Shift+F10 or the Menu key.

Do:

- Offer the same actions from a visible control too (a More button): a context menu is hidden by nature
- Keep the menu to actions on the element it opened from

Don't:

- Don't make a context menu the only way to an action
- Don't open it on a plain click; a click selects or opens

## conversation

A thread of messages between people, oldest first, with the place to write a reply.

**avatarShape** (default `circle`)

- `circle`: loading messages show a round avatar

**mark** (default `day`)

- `day`: where one day's messages start
- `unread`: where the messages the person has not read start

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Name the conversation after its subject ("Ticket 1042: Leak under the sink")
- Mark where unread messages start, in words

Don't:

- Don't announce every message of a long history on load; render the history, then let new ones arrive
- Don't reverse the order; the newest message is last, next to the reply box

## dashboard

A signed-in home: page header with actions, key figures, a card grid and recent activity.

Do:

- Lead with three or four figures the person checks every visit
- Keep page actions to one main action and one secondary action

Don't:

- Don't put more than eight cards above the activity; link to the full list
- Don't show a stat without its comparison when the trend matters

## date-picker

Takes a date by typing it or picking it from a calendar: a start date, a deadline.

Lowest text contrast 7.81:1 (APCA Lc -87.1).

Do:

- Let people type the date; the calendar is for browsing
- Set minValue and maxValue so impossible dates can't be chosen

Don't:

- Don't write the format in the placeholder; the segments already show it
- Don't use a date picker for dates far in the past, like a birth date

## date-range-picker

Takes a start and an end date by typing them or picking them from a calendar: a stay, a report period.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Let people type the dates; the calendar is for browsing
- Set minValue and maxValue so impossible ranges can't be chosen

Don't:

- Don't write the format in the placeholder; the segments already show it
- Don't use a date picker for dates far in the past, like a birth date

## detail

One item in depth: breadcrumbs, media, body sections, a side panel and a sticky action bar on phones.

**bar** (default `none`)

- `shown`: the page shows the sticky action bar below the expanded breakpoint, so the panel's action is hidden there
- `none`: no action bar; the panel's action shows at every width

**titleLength** (default `regular`)

- `regular`: the title in headline.lg at every width
- `long`: a title over LONG_TITLE characters: title.lg below the expanded breakpoint, so it takes fewer lines on phones and tablets

Do:

- Put the one main action in the side panel and, on phones, in the sticky action bar
- Break long bodies into titled sections; use an accordion for a syllabus or FAQ

Don't:

- Don't show two different main actions in the panel and the bar
- Don't hide price or availability below the fold on phones

## dialog

A modal that asks for a decision or a short, focused task.

**kind** (default `standard`)

- `standard`: a task or a choice; closes on Escape, the close button or a press outside
- `alert`: an urgent decision such as a destructive confirmation; role alertdialog, no close button, always centred

**size** (default `md`)

- `sm`: a confirmation or a single choice
- `md`: the default: a short form
- `lg`: a longer form or a preview

**compact** (default `sheet`)

- `sheet`: below 600 px a standard dialog becomes a bottom sheet

**frame** (default `overlay`)

- `overlay`: in a modal layer over the page, fixed to the viewport
- `inline`: in the page flow with its scrim, for documentation previews

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Title the dialog with the question or task: Leave this course?
- Name buttons by their result: Leave course, Keep learning; put the main action last
- Use the alert kind for destructive confirmations

Don't:

- Don't open a dialog from a dialog; use steps inside one dialog
- Don't use a dialog for messages that need no decision; use a toast or a notification

## disclosure

Shows and hides one section of content under a heading.

**appearance** (default `plain`)

- `plain`: no box: the trigger and panel sit on the surface
- `contained`: a bordered box around the trigger and panel

Lowest text contrast 7.5:1 (APCA Lc -86.3).

Do:

- Write the title as the question or topic the panel answers
- Set headingLevel to fit the page outline

Don't:

- Don't hide content most people need; show it
- Don't put a disclosure inside another disclosure

## divider

Separates groups of content with a hairline.

**orientation** (default `horizontal`)

- `horizontal`: between stacked groups
- `vertical`: between items in a row: toolbar groups, metadata

**emphasis** (default `subtle`)

- `subtle`: the default quiet hairline
- `default`: a visible rule between distinct regions
- `strong`: a heavy rule: totals and section ends

**inset** (default `none`)

- `none`: edge to edge
- `start`: starts after the row's leading inset (list rows with icons)
- `both`: inset on both sides

Do:

- Use a subtle divider between groups of one region
- Prefer spacing over dividers when groups already have headings

Don't:

- Don't use a divider as the only cue that two controls differ
- Don't stack a divider against a card border

## drawer

A modal side panel for filters, settings or details beside the page.

**side** (default `end`)

- `end`: slides from the end edge (right in left-to-right languages): details and filters
- `start`: slides from the start edge: navigation

**frame** (default `overlay`)

- `overlay`: in a modal layer over the page, fixed to the viewport
- `inline`: in the page flow with its scrim, for documentation previews

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Use a drawer for filters, settings or details that relate to the page behind it
- Put the apply or save action in the footer, so it stays visible while the body scrolls

Don't:

- Don't use a drawer for a decision that needs full attention; use a dialog
- Don't open a drawer from a drawer

## drop-zone

An area to drop files on, with a button that picks the same files from the device.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Always keep the Browse button: people using a keyboard, a switch or one finger cannot drag
- Say in the hint which files are accepted and how large they may be

Don't:

- Don't make the drop area the only way to add a file
- Don't accept a file type the hint does not name

## empty

A page with nothing in it yet: its title, why it is empty and the one action that fills it.

Do:

- Say what will appear here and how: Save a course to find it here
- Give the one action that fills the page, in the reader's words

Don't:

- Don't show an empty table or grid with no explanation
- Don't offer several competing actions in an empty page

## empty-state

Explains why a region is empty and offers the action that fills it.

**art** (default `illustration`)

- `illustration`: an illustration from the imagery pipeline above the title

**size** (default `section`)

- `section`: inside a card, list or panel
- `page`: the main content of a whole page

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Say why it is empty and what happens next: No saved courses yet. Save a course to find it here
- Offer one action that fills the region
- Use the page size only when the empty region is the whole page

Don't:

- Don't blame the reader or use jokes for empty states that block a task
- Don't use an empty state for an error; use an error state

## error

A page whose content failed to load, with one recovery action.

Do:

- Say what failed and what to do: We couldn't load your grades. Try again in a moment
- Keep the recovery to one action that retries what failed

Don't:

- Don't blame the reader or show a stack trace
- Don't send people away from the page when retrying would work

## error-state

Explains why content could not load and offers the action that recovers.

**art** (default `illustration`)

- `illustration`: an illustration from the imagery pipeline above the title

**size** (default `section`)

- `section`: a card, list or panel that failed to load
- `page`: a whole page that failed (not found, server error, offline)

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Say what failed in plain words and give one recovery action: Try again
- Keep what the reader typed or chose; recovering must not lose work
- Show an error reference only when support needs it

Don't:

- Don't show stack traces or status codes as the title
- Don't use an error state for an empty result; use an empty state

## field

The shared frame of an input: label, necessity indicator, control box, description and error.

**appearance** (default `outlined`)

- `outlined`: a bordered box

**placement** (default `above`)

- `above`: the label sits above the control

**size** (default `md`)

- `sm`: dense toolbars, filter rows and property lists, beside small buttons
- `md`: the default, beside default buttons in a toolbar or form
- `lg`: roomy forms; the only size with a floating label

**case** (default `sentence`)

- `sentence`: labels as written

**float** (default `rest`)

- `rest`: a floating label resting in an empty, unfocused control (set by the input)
- `raised`: a floating label raised above the value (set by the input)

**label-visibility** (default `shown`)

- `shown`: the label is drawn
- `hidden`: the label is read by screen readers only, where a heading or the row already names the field (set by the input's labelHidden)

Lowest text contrast 5.13:1 (APCA Lc -38.9).

Do:

- Give every field a visible label that names the value: Email address, Card number
- Explain the format in the description before the user types, not only in the error
- Write errors that say how to fix the value: Enter a date after today

Don't:

- Don't use the placeholder as the label; it disappears as soon as the user types
- Don't signal an error with colour alone; the error icon and message carry it

## file-card

A file in a list of attachments or uploads: what it is, how large, and whether it has arrived.

Lowest text contrast 5.36:1 (APCA Lc 75.9).

Do:

- Show each file's size, and say why an upload failed in words, beside the file
- Name the remove button after the file, so a screen reader says which file it removes

Don't:

- Don't show only a red icon for a failed upload
- Don't shorten a file's name with an ellipsis when the name is the only way to tell files apart

## file-trigger

Opens the device's file picker or camera from the button it wraps.

Do:

- Say beside it which files are accepted and how large they may be
- Pair it with a DropZone when people often drag files in

Don't:

- Don't hide the chosen file's name; show it in a FileCard
- Don't use it for a choice that is not a file

## form

Groups fields and submits them; a failed submit shows a focused error summary linking to each field.

Lowest text contrast 7.08:1 (APCA Lc -83).

Do:

- Validate on submit and show every error at once in the summary
- Use the same words in the summary as next to the field

Don't:

- Don't disable the submit button until the form is valid; let the summary explain
- Don't clear the user's answers when a submit fails

## grid

Lays children out in equal columns with a token gap.

**columns** (default `1/2/3`)

- `1`: one column
- `2`: two equal columns: a split view or a pair of cards
- `3`: three equal columns: card grids on wide screens
- `4`: four equal columns: KPI rows and product tiles
- `6`: six equal columns: thumbnails and logos
- `12`: the twelve-column page grid
- `1/2`: 1 on compact screens, 2 on medium (600 px) up
- `1/2/3`: 1 on compact screens, 2 on medium (600 px) up, 3 on expanded (1024 px) up
- `1/2/4`: 1 on compact screens, 2 on medium (600 px) up, 4 on expanded (1024 px) up
- `1/3`: 1 on compact screens, 3 on medium (600 px) up
- `1/12`: 1 on compact screens, 12 on medium (600 px) up
- `2/4`: 2 on compact screens, 4 on medium (600 px) up
- `2/3/6`: 2 on compact screens, 3 on medium (600 px) up, 6 on expanded (1024 px) up
- `4/8/12`: 4 on compact screens, 8 on medium (600 px) up, 12 on expanded (1024 px) up

**gap** (default `md`)

- `none`: no gap
- `sm`: tight cells: thumbnails and chips
- `md`: the default between cards
- `lg`: roomy cells: feature tiles
- `gutter`: the page gutter, for page-level columns

**align** (default `stretch`)

- `stretch`: cells in a row share its height
- `start`: cells keep their own height, top-aligned
- `center`: cells centre in their row

Do:

- Use a responsive count (1/2/3) for card grids so they reflow from phone to desktop
- Use stretch so cards in a row share their height
- Use the gutter gap for page-level columns so they line up with the page grid
- Use 1/12 with GridItem spans for tiles and panels of different widths (8 beside 4)

Don't:

- Don't use a fixed 4, 6 or 12 columns for content that must stay readable on phones; use a responsive count such as 1/2/4
- Don't use Grid for a single row of items; use a row Stack

## grid-item

One cell of a twelve-column Grid that spans several columns, and the whole row on compact screens.

**span** (default `12`)

- `1`: one column from medium (600 px) up
- `2`: 2 of 12 columns from medium (600 px) up
- `3`: 3 of 12 columns from medium (600 px) up
- `4`: 4 of 12 columns from medium (600 px) up
- `5`: 5 of 12 columns from medium (600 px) up
- `6`: 6 of 12 columns from medium (600 px) up
- `7`: 7 of 12 columns from medium (600 px) up
- `8`: 8 of 12 columns from medium (600 px) up
- `9`: 9 of 12 columns from medium (600 px) up
- `10`: 10 of 12 columns from medium (600 px) up
- `11`: 11 of 12 columns from medium (600 px) up
- `12`: the whole row from medium (600 px) up

**span-medium** (default `same`)

- `1`: one column from medium (600 px) to expanded (1024 px)
- `2`: 2 of 12 columns from medium (600 px) to expanded (1024 px)
- `3`: 3 of 12 columns from medium (600 px) to expanded (1024 px)
- `4`: 4 of 12 columns from medium (600 px) to expanded (1024 px)
- `5`: 5 of 12 columns from medium (600 px) to expanded (1024 px)
- `6`: 6 of 12 columns from medium (600 px) to expanded (1024 px)
- `7`: 7 of 12 columns from medium (600 px) to expanded (1024 px)
- `8`: 8 of 12 columns from medium (600 px) to expanded (1024 px)
- `9`: 9 of 12 columns from medium (600 px) to expanded (1024 px)
- `10`: 10 of 12 columns from medium (600 px) to expanded (1024 px)
- `11`: 11 of 12 columns from medium (600 px) to expanded (1024 px)
- `12`: the whole row from medium (600 px) to expanded (1024 px)
- `same`: the same columns as span from medium (600 px) up

Do:

- Put GridItems in a Grid with columns 1/12, and make the spans of one row add up to 12 (8 beside 4, or 3 four times)
- Set spanMedium where a row is too tight between 600 and 1024 px (four 3-column tiles as two 6-column ones)

Don't:

- Don't put GridItems in a Grid of fewer than twelve columns; a span wider than the grid adds columns past its edge
- Don't use GridItem for equal cells; a Grid column count says that without spans

## grid-list

A list of rows to navigate, select and act on; rows can contain buttons.

**appearance** (default `plain`)

- `plain`: rows on the page surface

**avatarShape** (default `circle`)

- `circle`: loading rows show a round avatar

**leading-column** (default `none`)

- `none`: rows draw a leading avatar or icon only where they have one
- `mark`: every row keeps a column for a small mark (an unread dot), shown or not
- `icon`: every row keeps a column for an icon, shown or not
- `avatar`: every row keeps a column for an avatar, shown or not

**dividers** (default `inset`)

- `inset`: a hairline that starts after the leading avatar or icon

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Use a GridList when rows need their own buttons or links
- Name the list with aria-label or aria-labelledby
- Set leadingColumn when some rows have a mark (an unread dot) and others not, so every row's text starts at one edge
- Put status and priority pills in meta, under the label, so the label keeps the row's width

Don't:

- Don't use a GridList for a simple choice; use a ListBox or RadioGroup
- Don't hide a row's only action behind hover
- Don't show more than two pills on a row

## heading

A section heading whose level and visual role are set separately.

**role** (default `headline.md`)

- `display.lg`: the largest hero heading
- `display.md`: a hero heading
- `display.sm`: a short hero heading
- `headline.lg`: the page title
- `headline.md`: section headings
- `headline.sm`: subsection headings
- `title.lg`: card, dialog and panel headings
- `title.md`: list group headings
- `title.sm`: the smallest heading

**tone** (default `primary`)

- `primary`: the main text colour
- `secondary`: a quieter heading for a supporting group
- `brand`: the primary colour, for marketing headings

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Set level from the document outline: one level 1 per page, no skipped levels
- Set role from how prominent the heading should look

Don't:

- Don't pick a lower level to get a smaller heading; change the role
- Don't use Heading for text that does not start a section

## icon-button

Starts an action shown by an icon alone: close, more options, bookmark.

**emphasis** (default `standard`)

- `standard`: an icon on the surface; toolbars, cards and dismiss buttons
- `filled`: the main action when it is an icon: play, send
- `outlined`: a secondary icon action with a visible boundary

**size** (default `md`)

- `sm`: dense rows and chips
- `md`: the default
- `lg`: media controls and touch-first layouts

Lowest text contrast 99:1 (APCA Lc 0).

Do:

- Name every icon button with a label that says the action: Close dialog, Bookmark course
- Use icons people already know; pair an unfamiliar one with a tooltip

Don't:

- Don't use an icon button for the main action of a form; use a labelled button
- Don't put two icon buttons with the same icon and different actions in one view

## image

A picture at a fixed aspect ratio with the system's image corner.

**ratio** (default `wide`)

- `auto`: the picture's own ratio
- `square`: 1:1, for thumbnails and logos
- `landscape`: 4:3, for product photos
- `wide`: 16:9, for course and video thumbnails
- `portrait`: 3:4, for people and book covers

**sizing** (default `fill`)

- `fill`: fills its container's width
- `intrinsic`: keeps the width attribute or the picture's own width

**fit** (default `cover`)

- `cover`: crops to fill the frame
- `contain`: shows the whole picture inside the frame (logos)

**placeholder** (default `pulse`)

- `pulse`: the pending frame pulses

**corner** (default `image`)

- `image`: the system's image corner
- `none`: square, inside cards whose corner already clips
- `full`: a circle or pill

Do:

- Write alt text that says what the picture shows; pass alt="" when it is decorative
- Use one ratio for every image in a grid; with ratio auto, pass width and height so the frame keeps its room while the picture loads

Don't:

- Don't put text inside the picture; it cannot be translated or resized
- Don't use contain for photos; the letterbox looks broken

## inline-notification

A status message placed next to the content it is about.

**tone** (default `info`)

- `info`: neutral information the reader may act on
- `success`: an action finished as intended
- `warning`: something needs attention before it becomes a problem
- `danger`: an error or a blocked action

Lowest text contrast 7.03:1 (APCA Lc -82.5).

Do:

- Place the notification next to the content it is about, above the form or section
- Lead with what happened, then what to do: Payment failed. Update your card to keep access
- Use danger only for errors the reader must fix

Don't:

- Don't use an inline notification for page-wide news; use a banner
- Don't stack several notifications; merge them into one message

## link

Navigates to another page, section or site; the text says where it goes.

**decoration** (default `colored`)

- `colored`: standalone links are coloured without an underline

**context** (default `standalone`)

- `standalone`: a link on its own line or in a list: View all courses
- `inline`: a link inside running text; always underlined

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Write link text that makes sense out of context: View the syllabus, not Click here
- Use a link to go somewhere and a button to do something

Don't:

- Don't open a new tab without saying so; external links announce it
- Don't remove the underline from links inside paragraphs

## list

A browsable collection: filters, sort, search, results, selection, loading, empty and error states, pagination.

Do:

- Show the result count as soon as filters change; it is announced politely
- Offer one recovery in the empty state: clear the filters

Don't:

- Don't hide the sort when results are paged; people sort before they page
- Don't put more than six facets in the sidebar; group the rest

## list-box

A list of options to select one or several from, always visible.

**selection** (default `fill-and-check`)

- `fill-and-check`: selected options get both

**leading-column** (default `none`)

- `none`: options draw a leading icon only where they have one
- `mark`: every option keeps a column for a small mark (a dot), shown or not
- `icon`: every option keeps a column for an icon, shown or not

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Name the list with aria-label or aria-labelledby
- Add a description line when option labels alone are ambiguous
- Set leadingColumn when some options have an icon and others not, so every label starts at one edge

Don't:

- Don't use a ListBox for navigation; use links
- Don't put buttons inside options; use a GridList

## loading-indicator

Shows that content is loading when the wait has no known length.

**size** (default `md`)

- `sm`: inside a button, a field or a table cell
- `md`: the default, inside a card or panel
- `lg`: a whole page or a large region

**layout** (default `inline`)

- `inline`: the label sits beside the spinner
- `stacked`: the label sits under the spinner, centred

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Name what is loading: Loading your courses
- Use a skeleton instead when the layout of the coming content is known

Don't:

- Don't show a spinner for waits under about 300 ms; it flickers
- Don't use a spinner when progress is known; use a progress bar

## menu

A list of actions or options in a popover, opened from a button.

**selection** (default `fill-and-check`)

- `fill-and-check`: a selected option gets a tinted fill and a check mark

Lowest text contrast 4.58:1 (APCA Lc -53.4).

Do:

- Start item labels with a verb for actions: Rename, Download certificate
- Group related items in sections and put destructive items last, after a separator
- Show keyboard shortcuts only when the app supports them everywhere

Don't:

- Don't use a menu for site navigation; use navigation links or the navigation menu
- Don't nest submenus more than one level

## message

One message in a thread between people: its author, time, text, attachments and delivery.

**kind** (default `message`)

- `message`: a message the thread's people see
- `note`: an internal note, seen by the team only

**status** (default `sent`)

- `sent`: delivered
- `sending`: on its way
- `failed`: not sent; the app offers a retry

Lowest text contrast 5.14:1 (APCA Lc 72.9).

Do:

- Pass the time already formatted in the reader's time zone, with its machine-readable value
- Mark an internal note as a note, so nobody mistakes it for a reply the customer saw

Don't:

- Don't show a failed message without saying it was not sent and offering a retry
- Don't put actions inside the message text; pass them as attachments or beside the thread

## meter

Shows a measured amount within a known range: storage used, a quota, a score.

**size** (default `md`)

- `sm`: inside cards and list rows
- `md`: the default
- `lg`: a page-level progress summary

**tone** (default `primary`)

- `primary`: a neutral amount in the brand colour
- `success`: an amount in a good range
- `warning`: an amount nearing its limit
- `danger`: an amount at or over its limit

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Always give a label, visible or as aria-label: Storage used
- Set the tone from the amount's meaning: warning above 80 %, danger above 95 %

Don't:

- Don't use a meter for task progress; use a ProgressBar
- Don't rely on the tone alone; the value text says the amount

## nav-link

A link in site or app navigation; marks the current page.

**indicator** (default `underline`)

- `underline`: the current page gets an underline in the primary colour

**size** (default `md`)

- `sm`: dense toolbars and footers
- `md`: the default, site headers and side navigation

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Mark the link to the current page with isCurrent; it sets aria-current="page"
- Keep labels to one or two words: Courses, Degrees, For business

Don't:

- Don't use nav links for actions; use buttons
- Don't mark more than one link in a navigation as current

## navigation

The system's destinations as a bottom bar, rail, sidebar or drawer, marking the current page.

**container** (default `bottom-nav`)

- `bottom-nav`: an app-style bar of three to five destinations at the bottom of a phone screen
- `rail`: a narrow column of icons with labels at tablet width
- `sidebar`: a permanent side column with the brand block on wide screens
- `drawer`: the destinations listed inside the header's menu drawer
- `switcher`: the workspace switcher's frame: fills a sidebar's width, shrinks in a header and cuts the name short

**style** (default `bar`)

- `bar`: a full-width bar
- `floating`: a floating pill above the page

**labels** (default `always`)

- `always`: a label under every icon
- `selected`: a label under the current destination only

**frame** (default `fixed`)

- `fixed`: pinned to the viewport (the app shell)
- `inline`: in the page flow (documentation)

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Keep one list of destinations; the shell shows it as a bottom bar, rail, sidebar or drawer by width
- Pass the current path so the current destination is marked for everyone, not only by colour
- Group an app's destinations into labelled sections, give a module with a few pages one parent entry with children, and give every count a label that says what it counts
- Put the workspace switcher above the destinations it changes, and name the current workspace on its button

Don't:

- Don't put more than five destinations in the bottom bar; the rest go into More
- Don't hide the labels of a rail; icons alone are ambiguous

## navigation-menu

The site header's mega menu: disclosure buttons that open panels of grouped links. Status: beta.

**frame** (default `overlay`)

- `overlay`: an open panel floats over the page under the header
- `inline`: an open panel pushes the content below it down (stacked mobile navigation, documentation)

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Group panel links under short headings people scan: Subjects, Programmes, For teams
- Give every top-level item a landing page as well as a panel, or make it a plain link
- Keep panels to three or four groups of five to seven links

Don't:

- Don't open panels on hover alone; a press or Enter opens them
- Don't put actions such as Sign out in the navigation menu; use a menu on the account button

## not-found

A full 404 page inside the site header and footer, with search or a way home.

Do:

- Offer search when the site has it; it recovers most broken links
- Give one main way out and at most one secondary link

Don't:

- Don't show a bare 404 code as the title; say the page wasn't found
- Don't redirect to the home page without saying the link was broken

## number-field

Takes a number with steppers: seats, hours per week, a price.

Do:

- Set minValue, maxValue and step so the steppers and keys stay in range
- Use formatOptions for currency and units instead of typing them in the label

Don't:

- Don't use a number field for identifiers like card or phone numbers; use a text field
- Don't make the user step through a wide range; use a slider or a text field

## pagination

Moves between pages of a long list of results.

**labels** (default `visible`)

- `visible`: Previous and Next show their words beside the arrows
- `hidden`: Previous and Next show arrows only (their names stay for assistive technology)

Lowest text contrast 4.82:1 (APCA Lc -78.4).

Do:

- Show the first, the last and the pages around the current one
- Give each page a URL so results can be shared and the back button works

Don't:

- Don't paginate fewer than about three pages of results
- Don't move focus to the top of the page silently; move it to the results heading

## password-field

Takes a password, with a button that shows or hides what was typed.

Do:

- Set autoComplete to current-password or new-password so password managers fill it
- State the password rules in the description before the user types

Don't:

- Don't block pasting into a password field
- Don't ask for the password twice; the show button lets the user check it

## popover

A small panel anchored to its trigger with extra detail or a quick setting.

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Give the popover a title; it names the dialog for screen readers
- Keep it short: a definition, a breakdown, a quick setting

Don't:

- Don't put a form with several fields in a popover; use a dialog or a drawer
- Don't open a popover on hover; use a tooltip for hover hints

## progress-bar

Shows how far a task, an upload or a course has progressed.

**size** (default `md`)

- `sm`: inside cards and list rows
- `md`: the default
- `lg`: a page-level progress summary

**tone** (default `primary`)

- `primary`: progress in the brand colour
- `success`: progress toward a goal that is going well
- `warning`: progress that needs attention
- `danger`: progress that is failing or overdue

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Always give a label, visible or as aria-label: Course progress, Uploading syllabus.pdf
- Use isIndeterminate when the amount is unknown

Don't:

- Don't use a progress bar for a measurement that can go down; use a Meter
- Don't rely on the tone alone; the value text says how far

## progress-ring

Shows progress as a ring, for compact places such as tiles and list rows.

**size** (default `md`)

- `sm`: inline with text; no value inside
- `md`: list rows and tiles
- `lg`: a course or goal summary

**tone** (default `primary`)

- `primary`: progress in the brand colour
- `success`: a goal going well
- `warning`: needs attention
- `danger`: failing or overdue

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Give the ring a label (aria-label) that says what is progressing
- Use the sm size next to a visible value; it shows none inside

Don't:

- Don't use a ring where a bar fits; bars are easier to compare
- Don't show more than one ring per row

## property-list

A record's properties in a side panel: one line per property, label then value, edited in place.

Lowest text contrast 5.13:1 (APCA Lc -38.9).

Do:

- Use a property list for the facts of a record beside its main content: status, priority, owner, dates, tags
- Keep labels to one or two words; the value does the talking
- Edit in place: a quiet select for a choice, tags with Add for a set of words

Don't:

- Don't put full-size form fields with helper text in a side panel; that is a form
- Don't add a save button; each change applies as it is made

## radio-group

Picks exactly one option from a short visible list: plan, delivery speed, answer.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Use a radio group for two to six options the user should compare
- Preselect the safest or most common option when one exists

Don't:

- Don't use a radio group for a long list; use a select
- Don't use a single radio; use a checkbox

## rating-input

A score from one to five chosen with stars, each star named in words.

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Say what is being rated in the label ("Rate the visit")
- Show the chosen score in words nearby when it matters, such as in a summary

Don't:

- Don't use stars for a choice that is not a score; use a RadioGroup
- Don't submit on the first press; let people change their score

## search

Search: recent and popular searches, results grouped by type, and a no-results state with a recovery action.

Do:

- Show recent searches before the person types; let them remove each one
- Group results by type with a heading per group and a link to see all

Don't:

- Don't show an empty page for no results; offer a recovery and popular searches
- Don't search on every keystroke over the network without a debounce

## search-field

Takes a search query: courses, lessons, help articles.

Do:

- Say what the search covers in the label or placeholder: Search 7,000 courses
- Keep the query in the field after the results load

Don't:

- Don't clear the query when the user returns to the results
- Don't hide the label; a visually hidden label still needs to exist

## segmented-control

Two to five options of which exactly one is chosen, shown side by side: a view switch.

**size** (default `md`)

- `sm`: dense toolbars, beside small buttons and fields
- `md`: the default, beside default buttons and fields
- `lg`: beside large buttons and fields

Lowest text contrast 5.69:1 (APCA Lc 71.6).

Do:

- Use it for two to five views or modes of the same content
- Keep labels to a word or two; add an icon only beside a label

Don't:

- Don't use it to submit or run an action; that is a Button
- Don't use it for more than five options; use a Select

## select

Picks one option from a list in a popover: country, course language, sort order.

**selection** (default `fill-and-check`)

- `fill-and-check`: the selected option takes the fill and shows the check mark

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Use a select for five or more options, or when space is tight
- Order options the way people look for them: alphabetically, or by popularity

Don't:

- Don't use a select for two or three options; show them as radios
- Don't use a select to trigger actions; use a menu

## server-error

A full 500 page inside the site header and footer, with an error reference and one recovery action.

Do:

- Show the error reference so support can find the failure
- Offer one recovery: try again, or go back to where the reader was

Don't:

- Don't show technical details beyond the reference
- Don't hide the site header and footer; they are the other ways out

## settings

Sections of settings with side navigation, plus the engine's appearance, motion, sound, language and delete-account rows.

Do:

- Save each setting as soon as it changes; say so in the section description
- Group settings by what people are trying to do: notifications, privacy, billing

Don't:

- Don't hide the delete account row; put it last, behind a confirmation
- Don't duplicate the engine's appearance and motion rows in your own sections

## sheet

A modal bottom panel for a short set of options or a quick task.

**frame** (default `overlay`)

- `overlay`: in a modal layer over the page, fixed to the viewport
- `inline`: in the page flow with its scrim, for documentation previews

Lowest text contrast 5.61:1 (APCA Lc -64.8).

Do:

- Use a sheet for a short set of choices on compact width: Share, Download, Report
- Stack the footer actions with the main action first, full width

Don't:

- Don't put long forms in a sheet; use a page or a dialog
- Don't rely on swiping to close; Escape, a press on the scrim and a visible action also close it

## site-footer

The site footer: brand block, link columns, social and app links, newsletter and the legal line.

**variant** (default `columns`)

- `columns`: brand block and link columns
- `mega`: a lead row with newsletter and app badges, then up to six columns
- `centered`: the logo, one centred row of links, social links and the legal line
- `minimal`: one legal line

**surface** (default `base`)

- `base`: the page surface
- `sunken`: the sunken surface
- `inverse`: the inverse surface
- `brand`: the brand band

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Group links into short columns with plain titles: Company, Support, Community
- Keep the legal line on every page, including minimal ones

Don't:

- Don't repeat the whole primary navigation in the footer
- Don't put essential actions only in the footer; people rarely scroll that far

## site-header

The site header: logo, primary navigation, search, utilities and account, with engine-owned compact and scroll behaviour.

**variant** (default `standard`)

- `standard`: logo start, primary navigation, utility and account at the end
- `centered-logo`: navigation and utilities split around a centred logo
- `stacked`: a thin meta bar above the main bar
- `mega`: primary navigation opens full-width panels of link groups
- `search-first`: the search field takes the centre
- `minimal`: logo and one exit action only (auth, checkout)
- `app-bar`: back, page title and page actions (signed-in apps)
- `immersive`: transparent over a hero with a scrim, solid after scrolling
- `contextual`: a selection count and bulk actions while selecting

**scroll** (default `sticky`)

- `static`: scrolls away with the page
- `sticky`: stays at the top
- `hide-on-scroll-down`: hides while scrolling down; returns on scroll up and on focus
- `elevate-on-scroll`: stays and gains a shadow once the page scrolls
- `condense`: stays and shrinks to a compact height

**surface** (default `base`)

- `base`: the page surface
- `raised`: the raised surface
- `brand`: the brand band
- `inverse`: the inverse surface
- `frosted`: a translucent blurred surface (solid where transparency is reduced)

**phase** (default `rest`)

- `rest`: at the top of the page
- `scrolled`: the page has scrolled
- `hidden`: hidden while scrolling down

**mode** (default `page`)

- `page`: on a page
- `inline`: in the page flow (documentation)

Lowest text contrast 5.69:1 (APCA Lc 71.6).

Do:

- Keep primary navigation to five destinations or fewer; the header moves extras into More
- Give every icon action a label; it is the accessible name and the tooltip
- Use the minimal variant for sign-in and checkout so people stay in the flow

Don't:

- Don't put a newsletter or long text in the header; it belongs in the footer
- Don't use the brand or inverse surface for a header that sits on the brand surface already

## skeleton

A placeholder in the shape of content that is still loading.

**shape** (default `text`)

- `text`: lines of text in a type role; the last of several lines is shorter
- `block`: media at 16:9
- `circle`: an avatar
- `button`: a button
- `fill`: fills the box its parent sizes: an image frame, an avatar, a chart's plot area

**animation** (default `pulse`)

- `pulse`: a slow pulse

Do:

- Match the skeleton to the layout that will load so nothing jumps: give text lines the role the text will have
- Set aria-busy on the loading region and name what is loading in visually hidden text; skeletons are hidden from screen readers

Don't:

- Don't set delay to 0 for loads that are usually fast; the default wait keeps them from flashing
- Don't use a skeleton for content that failed; show an error

## slider

Picks a value or a range from a continuous scale: price range, playback speed, daily goal.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Show the current value next to the label, formatted: $20 – $120
- Use a slider when the exact value matters less than its position on the scale

Don't:

- Don't use a slider for a precise value; use a number field
- Don't make the scale so long that one step is smaller than a pixel

## split-button

A main action beside a menu of related actions.

Do:

- Put the action people take most on the main button
- Keep the menu's actions about the same thing as the main one

Don't:

- Don't put a destructive action on the main button
- Don't use it when the menu holds the only useful actions; use a Menu button

## split-view

A list beside the detail of the item chosen in it; one pane at a time on phones.

**showing** (default `list`)

- `list`: nothing is open: the list fills a phone screen
- `detail`: an item is open: its detail fills a phone screen, with Back

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Keep the list's selection on the open item, so people see which one the detail belongs to
- On phones, return focus to the list item when Back closes the detail

Don't:

- Don't open the detail in a dialog on wide screens; it has room beside the list
- Don't remove the Back button on phones; it is the only way back without the browser's

## stack

Lays children out in a row or a column with a token gap.

**direction** (default `column`)

- `column`: children stack top to bottom
- `row`: children sit side by side in reading order

**gap** (default `md`)

- `none`: no gap; children touch
- `xs`: the tightest gap, for an icon and its label
- `sm`: related items: a label and its value
- `md`: the default between items of one group
- `lg`: between groups inside a section
- `xl`: between sections of a page

**align** (default `stretch`)

- `stretch`: children fill the cross axis
- `start`: children align to the start of the cross axis
- `center`: children centre on the cross axis
- `end`: children align to the end of the cross axis
- `baseline`: children share a text baseline (rows of mixed type sizes)

**justify** (default `start`)

- `start`: children pack at the start
- `center`: children pack in the centre
- `end`: children pack at the end
- `between`: the first and last children sit at the edges, the rest spread between

**wrap** (default `nowrap`)

- `nowrap`: children stay on one line
- `wrap`: children wrap onto new lines when they run out of room

Do:

- Use Stack for every one-dimensional layout so spacing follows the density
- Use a list element (as="ul") when the children are a list

Don't:

- Don't add margins to children to space them; set the gap
- Don't nest a row Stack only to centre one child; use align and justify

## stat

A key figure with its label and its change since the last period.

**size** (default `md`)

- `sm`: dense dashboards and table summaries
- `md`: the default KPI tile
- `lg`: a hero figure

**trend** (default `neutral`)

- `positive`: the change is good (set from the delta's sentiment)
- `negative`: the change is bad (set from the delta's sentiment)
- `neutral`: no change, or a change with no judgement

**align** (default `start`)

- `start`: aligned to the reading start
- `center`: centred, for a single hero figure

Lowest text contrast 5.14:1 (APCA Lc 72.9).

Do:

- Format the value with its unit and locale: $48,210, 92%
- Say what the change compares with: vs last month

Don't:

- Don't colour a change without its arrow and sign
- Don't mark a fall as negative when lower is better; set the sentiment

## stepper

Shows the steps of a flow and which are done, current and still to come.

**orientation** (default `horizontal`)

- `horizontal`: steps in a row, labels below (checkout, wide screens)
- `vertical`: steps in a column, labels beside (narrow screens, long descriptions)

Lowest text contrast 4.82:1 (APCA Lc -78.4).

Do:

- Keep step labels to one or two words: Shipping, Payment, Review
- Use vertical steps on narrow screens and when steps have descriptions

Don't:

- Don't use a stepper for fewer than three steps
- Don't make upcoming steps look clickable; the stepper shows status only

## surface

A region in another colour context: inverse, brand, sunken or the default.

**surface** (default `sunken`)

- `default`: the page surface (resets a nested region)
- `sunken`: a recessed well: code samples, filters, sidebars
- `inverse`: the opposite mode: a dark band in a light page
- `brand`: the primary colour as a surface: hero and promo bands

**padding** (default `md`)

- `none`: no padding
- `sm`: tight
- `md`: the default panel padding
- `lg`: roomy panels
- `section`: a full-width page band

**corner** (default `card`)

- `none`: square: full-bleed bands
- `card`: the card corner
- `dialog`: the larger dialog corner, for feature panels

Lowest text contrast 10.93:1 (APCA Lc -94.2).

Do:

- Use Surface to put any component on another background; it re-solves every colour inside
- Use brand for one promotional band per page

Don't:

- Don't paint a background colour on a div instead; components inside would not adapt
- Don't nest a brand surface inside another brand surface

## switch

Turns a setting on or off immediately: autoplay, dark captions, notifications.

**layout** (default `leading`)

- `leading`: the switch before its label, inline
- `trailing`: the label first and the switch at the row's end: settings lists

Lowest text contrast 9.26:1 (APCA Lc -90.8).

Do:

- Use a switch for a setting that takes effect at once, with no Save button
- Label the setting, not the state: Autoplay next lecture

Don't:

- Don't use a switch inside a form that needs submitting; use a checkbox
- Don't change the label text between on and off

## table

Rows of records in columns, with sorting, row selection and a sticky header.

**density** (default `comfortable`)

- `comfortable`: rows at the large control height

**overflow** (default `scroll`)

- `scroll`: the table scrolls sideways inside its box on narrow screens; the header sticks inside the box
- `visible`: the table never scrolls on its own; the header sticks to the page

**responsive** (default `cards`)

- `cards`: each row becomes a stacked card below 600 px

Lowest text contrast 5.69:1 (APCA Lc 71.6).

Do:

- Mark one column isRowHeader so screen readers announce each row by it
- Right-align numbers with the numeric option so digits line up

Don't:

- Don't use a table for layout or for fewer than two columns; use a list
- Don't put more than one action button in a row; use a menu

## tabs

Switches between views of the same content without leaving the page.

**style** (default `underline`)

- `underline`: an underline under the selected tab, on a full-width line

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Use tabs for peer views of one thing: Overview, Syllabus, Reviews
- Keep labels to one or two words and the tab count to about five

Don't:

- Don't use tabs for steps in a sequence; use a stepper
- Don't use tabs to navigate between pages; use navigation links with aria-current

## tag

A group of compact tags for filters, chosen values and topics; tags can be selected or removed.

**appearance** (default `tonal`)

- `tonal`: tags on a tinted container

**size** (default `md`)

- `sm`: dense filters and table cells
- `md`: the default

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Give the group a visible label or an aria-label: Topics, Filters
- Make tags removable when they are values the user chose

Don't:

- Don't use tags as buttons that start actions; use buttons
- Don't put more than three or four words in a tag

## tag-field

Tags people type themselves, added with Enter and removed one by one.

Do:

- Use it when people name their own tags; offer existing tags with a ComboBox instead
- Say in the description how to add a tag

Don't:

- Don't add a tag on blur; people lose half-typed text by tabbing away
- Don't allow the same tag twice

## text

Running text in one of the system's type roles and text tones.

**role** (default `body.md`)

- `display.lg`: the largest hero line
- `display.md`: a hero line
- `display.sm`: a short hero line or a big number
- `headline.lg`: page titles
- `headline.md`: section titles
- `headline.sm`: subsection titles
- `title.lg`: card and dialog titles
- `title.md`: list and panel titles
- `title.sm`: small titles and emphasised labels
- `body.lg`: lead paragraphs
- `body.md`: the default running text
- `body.sm`: secondary running text and dense tables
- `label.lg`: control labels
- `label.md`: small control labels and metadata
- `label.sm`: the smallest labels: badges and counters
- `caption`: captions and footnotes
- `overline`: an eyebrow above a title
- `code`: inline code and identifiers

**tone** (default `primary`)

- `primary`: the main text colour
- `secondary`: supporting text: descriptions and metadata
- `brand`: text in the primary colour, for emphasis
- `link`: the link colour, for text that sits beside a link and must match it
- `danger`: errors and destructive outcomes
- `success`: confirmations and positive outcomes
- `warning`: cautions
- `info`: neutral notices
- `inherit`: the parent's colour

**truncate** (default `none`)

- `none`: text wraps
- `line`: text stays on one line and ends in an ellipsis; string children become its tooltip

**align** (default `start`)

- `start`: aligned to the reading start
- `center`: centred
- `end`: aligned to the reading end

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Pick the role for what the text is, not for how big it should look
- Use the secondary tone for supporting text; every tone is proven at 4.5:1 (7:1 at increased contrast)

Don't:

- Don't use Text for headings; use Heading so the level is set
- Don't signal status with the tone alone; add an icon or words

## text-area

Collects a longer free-text value: a review, a question for the instructor, a cover note.

Lowest text contrast 5.14:1 (APCA Lc 72.9).

Do:

- Set rows to the length you expect, so the box shows the answer's size
- Show the count when there is a limit, before the user reaches it

Don't:

- Don't cut the user's text off at the limit without saying so
- Don't use a text area for a value that fits on one line

## text-field

Collects a short free-text value: a name, an email address, a coupon code.

Do:

- Match the input type and autocomplete to the value: type email with autoComplete email
- Size the field to the expected value, not to the column

Don't:

- Don't put a long instruction in the placeholder; use the description
- Don't validate on every keystroke; validate when the user leaves the field or submits

## timeline

Lists events in time order with a marker and a connecting line.

Lowest text contrast 5.95:1 (APCA Lc 74.5).

Do:

- Put the newest event first in activity feeds, the oldest first in order tracking
- Write titles as what happened: Order shipped, Assignment graded
- Pass onAction, or an event's href, so the whole row opens its record; keep the title plain text

Don't:

- Don't rely on the marker colour; the title says what happened
- Don't use a timeline for steps the user still has to take; use a Stepper
- Don't put a link or a button inside a row that opens its record; the row is the one press target

## toast

A brief message about an action just taken, with at most one action such as Undo. Status: beta.

**tone** (default `neutral`)

- `neutral`: a plain confirmation: Saved to your list
- `info`: neutral news about the action
- `success`: the action finished: Enrolled in Data Analysis
- `warning`: the action finished with a caveat
- `danger`: the action failed: Couldn't save your notes

**style** (default `inverse`)

- `inverse`: the inverse surface, high contrast against the page

**placement** (default `bottom-center`)

- `bottom-center`: bottom centre of the viewport

**frame** (default `fixed`)

- `fixed`: fixed to the viewport at the placement (the toast region)
- `inline`: in the page flow, for documentation previews

Lowest text contrast 5.14:1 (APCA Lc 73.2).

Do:

- Confirm what just happened in a few words: Removed from your list
- Offer Undo for actions that are easy to regret
- Keep toasts with an action on screen until they are dismissed

Don't:

- Don't put information people need later in a toast; it disappears
- Don't use a toast for errors that block the task; use an inline notification

## toggle-button

Turns one option on or off and shows which it is: Follow, Save for later, Bold.

**selection** (default `fill-and-check`)

- `fill-and-check`: selected toggles take the fill and show the check mark

**size** (default `md`)

- `sm`: toolbars and filter rows
- `md`: the default
- `lg`: beside large buttons and fields

Lowest text contrast 7.03:1 (APCA Lc -82.5).

Do:

- Keep the label the same in both states: Follow, not Follow / Unfollow
- Use a toggle for a state that applies at once, without a Save button

Don't:

- Don't use a toggle button for an action that happens once; use a button
- Don't group toggles that exclude each other; use a radio group or segmented control

## toolbar

The controls for one thing (an editor, a selection), reached with one Tab and arrow keys.

**orientation** (default `horizontal`)

- `horizontal`: controls in a row (arrow left and right)
- `vertical`: controls in a column (arrow up and down)

Do:

- Name the toolbar after what it controls ("Text formatting"), and put related controls between separators
- Use it when the controls act on one thing, so keyboard users cross them in one Tab

Don't:

- Don't put a toolbar's only copy of an action behind arrow keys alone; every control is also pressable
- Don't use it for a form's Cancel and Save; that is a ButtonGroup

## tooltip

A short hint about a control, shown on hover and keyboard focus.

Lowest text contrast 16.44:1 (APCA Lc 101.1).

Do:

- Name icon-only buttons with their own aria-label; the tooltip repeats it for sighted mouse users
- Keep the hint to a few words: Download for offline

Don't:

- Don't put essential or interactive content in a tooltip; it never shows on touch
- Don't put a tooltip on a disabled control; explain why it is disabled in text

## tree

Nested items people expand and collapse: folders, an outline, categories.

Lowest text contrast 7.03:1 (APCA Lc -82.5).

Do:

- Name the tree after what it holds ("Folders"), and keep labels short enough to read at depth
- Use it for real nesting; a flat list with groups is a ListBox or GridList

Don't:

- Don't nest deeper than people can follow; four or five levels is a lot on a phone
- Don't hide an item's actions in the tree; act on the selected item beside it
