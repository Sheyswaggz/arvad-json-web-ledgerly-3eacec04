# Ledgerly design system

Ledgerly: Invoices and estimates with server-computed taxes and discounts, payments, aging, a PDF and a balanced ledger

## Rules for anyone building with it

- Import components from `@ledgerly/ds`, icons from `@ledgerly/ds/icons`, and `@ledgerly/ds/styles.css` once at the app root. Put `themeScript` in an inline <script> in <head>; under a Content-Security-Policy that forbids inline scripts, load the package's `appearance.js` with <script src> in <head>, before the stylesheets.
- Never write colours, sizes, radii, shadows or durations. Use components; for custom layout use the CSS custom properties (`--ds-color-*`, `--ds-space-*`, `--ds-corner-*`) and the `.ds-text-<role>` classes.
- Pick surfaces with `<Surface tone="inverse | brand | sunken">`; everything inside adapts. Never invert colours by hand.
- Text roles: display.lg, display.md, display.sm, headline.lg, headline.md, headline.sm, title.lg, title.md, title.sm, body.lg, body.md, body.sm, label.lg, label.md, label.sm, caption, overline, code. Headings pick their level from the outline, not their size.
- Voice: neutral, friendly, second-person; sentence case; "Sign in"; errors say what happened, then how to fix it.
- Start new pages from a template: `auth`, `dashboard`, `table`, `list`, `detail`, `form`, `search`, `settings`, `empty`, `error`, `not-found`, `server-error`.

## Personality

soft-saas archetype: Clean, product-led SaaS: airy light surfaces, pill buttons, soft depth. Geometry pill, depth soft-shadow, density compact, motion productive, inter type at ratio 1.2, lucide icons.
## Components

- **accordion**: A stack of sections where each shows and hides its content under a heading
- **avatar**: A person's or organisation's picture, or their initials when there is none
- **avatar-group**: A row of overlapping avatars with a count of the rest
- **badge**: A count, a short status label or a dot that annotates another element
- **banner**: A page-level message about the whole product or account, shown under the header
- **board**: Work items in lanes (stages, people, days) that people move from lane to lane
- **box**: A neutral container: padding, an optional border and corner, in the colours around it
- **breadcrumbs**: Shows where the current page sits in the site hierarchy, with links to each level
- **button**: Starts an action; the label says what happens
- **button-group**: Lays out related actions together: a form's Cancel and Save, a card's actions
- **calendar**: Shows a month and picks a date: a session date, an exam slot, a delivery day
- **card**: A summary of one item (a course, a product, an article) that can link to its page
- **carousel**: A set of slides shown one at a time, moved with Previous and Next
- **chart**: A few numbers drawn as bars, lines or a donut, with the same numbers in a table
- **checkbox**: Turns one option on or off, alone or as one of several independent choices
- **checkbox-group**: Picks any number of options from a short list: topics to follow, days of the week
- **code-field**: Takes a short one-time code, such as the 6-digit code from a verification email
- **combo-box**: Picks one option from a long list by typing to filter it: university, skill, city
- **command-palette**: A modal search over pages and actions, opened from the keyboard
- **container**: Holds page content inside the page margins
- **context-menu**: The actions for an element, opened by right-click, long-press, Shift+F10 or the Menu key
- **conversation**: A thread of messages between people, oldest first, with the place to write a reply
- **date-picker**: Takes a date by typing it or picking it from a calendar: a start date, a deadline
- **date-range-picker**: Takes a start and an end date by typing them or picking them from a calendar: a stay, a report period
- **dialog**: A modal that asks for a decision or a short, focused task
- **disclosure**: Shows and hides one section of content under a heading
- **divider**: Separates groups of content with a hairline
- **drawer**: A modal side panel for filters, settings or details beside the page
- **drop-zone**: An area to drop files on, with a button that picks the same files from the device
- **empty-state**: Explains why a region is empty and offers the action that fills it
- **error-state**: Explains why content could not load and offers the action that recovers
- **field**: The shared frame of an input: label, necessity indicator, control box, description and error
- **file-card**: A file in a list of attachments or uploads: what it is, how large, and whether it has arrived
- **file-trigger**: Opens the device's file picker or camera from the button it wraps
- **form**: Groups fields and submits them; a failed submit shows a focused error summary linking to each field
- **grid**: Lays children out in equal columns with a token gap
- **grid-item**: One cell of a twelve-column Grid that spans several columns, and the whole row on compact screens
- **grid-list**: A list of rows to navigate, select and act on; rows can contain buttons
- **heading**: A section heading whose level and visual role are set separately
- **icon-button**: Starts an action shown by an icon alone: close, more options, bookmark
- **image**: A picture at a fixed aspect ratio with the system's image corner
- **inline-notification**: A status message placed next to the content it is about
- **link**: Navigates to another page, section or site; the text says where it goes
- **list-box**: A list of options to select one or several from, always visible
- **loading-indicator**: Shows that content is loading when the wait has no known length
- **menu**: A list of actions or options in a popover, opened from a button
- **message**: One message in a thread between people: its author, time, text, attachments and delivery
- **meter**: Shows a measured amount within a known range: storage used, a quota, a score
- **nav-link**: A link in site or app navigation; marks the current page
- **navigation-menu**: The site header's mega menu: disclosure buttons that open panels of grouped links
- **number-field**: Takes a number with steppers: seats, hours per week, a price
- **pagination**: Moves between pages of a long list of results
- **password-field**: Takes a password, with a button that shows or hides what was typed
- **popover**: A small panel anchored to its trigger with extra detail or a quick setting
- **progress-bar**: Shows how far a task, an upload or a course has progressed
- **progress-ring**: Shows progress as a ring, for compact places such as tiles and list rows
- **property-list**: A record's properties in a side panel: one line per property, label then value, edited in place
- **radio-group**: Picks exactly one option from a short visible list: plan, delivery speed, answer
- **rating-input**: A score from one to five chosen with stars, each star named in words
- **search-field**: Takes a search query: courses, lessons, help articles
- **segmented-control**: Two to five options of which exactly one is chosen, shown side by side: a view switch
- **select**: Picks one option from a list in a popover: country, course language, sort order
- **sheet**: A modal bottom panel for a short set of options or a quick task
- **skeleton**: A placeholder in the shape of content that is still loading
- **slider**: Picks a value or a range from a continuous scale: price range, playback speed, daily goal
- **split-button**: A main action beside a menu of related actions
- **split-view**: A list beside the detail of the item chosen in it; one pane at a time on phones
- **stack**: Lays children out in a row or a column with a token gap
- **stat**: A key figure with its label and its change since the last period
- **stepper**: Shows the steps of a flow and which are done, current and still to come
- **surface**: A region in another colour context: inverse, brand, sunken or the default
- **switch**: Turns a setting on or off immediately: autoplay, dark captions, notifications
- **table**: Rows of records in columns, with sorting, row selection and a sticky header
- **tabs**: Switches between views of the same content without leaving the page
- **tag**: A group of compact tags for filters, chosen values and topics; tags can be selected or removed
- **tag-field**: Tags people type themselves, added with Enter and removed one by one
- **text**: Running text in one of the system's type roles and text tones
- **text-area**: Collects a longer free-text value: a review, a question for the instructor, a cover note
- **text-field**: Collects a short free-text value: a name, an email address, a coupon code
- **timeline**: Lists events in time order with a marker and a connecting line
- **toast**: A brief message about an action just taken, with at most one action such as Undo
- **toggle-button**: Turns one option on or off and shows which it is: Follow, Save for later, Bold
- **toolbar**: The controls for one thing (an editor, a selection), reached with one Tab and arrow keys
- **tooltip**: A short hint about a control, shown on hover and keyboard focus
- **tree**: Nested items people expand and collapse: folders, an outline, categories
- **action-bar**: A sticky bottom region with the page's main actions and a price or count summary
- **app-shell**: The page frame: skip link, header, navigation by breakpoint, main content, action bar and footer
- **navigation**: The system's destinations as a bottom bar, rail, sidebar or drawer, marking the current page
- **site-footer**: The site footer: brand block, link columns, social and app links, newsletter and the legal line
- **site-header**: The site header: logo, primary navigation, search, utilities and account, with engine-owned compact and scroll behaviour
- **auth**: Sign in, sign up, magic link, one-time code and password reset in one centred card
- **dashboard**: A signed-in home: page header with actions, key figures, a card grid and recent activity
- **detail**: One item in depth: breadcrumbs, media, body sections, a side panel and a sticky action bar on phones
- **empty**: A page with nothing in it yet: its title, why it is empty and the one action that fills it
- **error**: A page whose content failed to load, with one recovery action
- **list**: A browsable collection: filters, sort, search, results, selection, loading, empty and error states, pagination
- **not-found**: A full 404 page inside the site header and footer, with search or a way home
- **search**: Search: recent and popular searches, results grouped by type, and a no-results state with a recovery action
- **server-error**: A full 500 page inside the site header and footer, with an error reference and one recovery action
- **settings**: Sections of settings with side navigation, plus the engine's appearance, motion, sound, language and delete-account rows

## Templates

- **auth**: sign in, sign up, magic link, one-time code, forgot password
- **dashboard**: page header, stat row, card grid, recent activity
- **table**: a sortable, selectable data table with a sticky header
- **list**: filters, sort, search, results, selection mode, loading, empty and error states
- **detail**: breadcrumbs, media, body sections, a side panel, a sticky action bar on phones
- **form**: grouped fields with inline validation and an error summary
- **search**: a command palette or results page with recent searches and a no-results state
- **settings**: sections of settings, plus the engine-added appearance, motion and sound rows
- **empty**: an empty state with one recovery action
- **error**: an error state with one recovery action
- **not-found**: a full 404 page with header and footer
- **server-error**: a full 500 page with header and footer
