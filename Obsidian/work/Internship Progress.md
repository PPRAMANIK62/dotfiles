## Tasks

### 1. Onboarding Checklist
- [x] render onboarding checklist on the right hand side panel
- [x] on hovering over a task:
	- [x] change the cursor to a question mark
	- [x] underline the task
	- [x] show a div to the left with img placeholder + text
- [x] auto detect events and change the circle to a tick when they are completed
- [x] click the heading/collapse chevron to collapse the section
- [x] should work on any project; not just the demo project. the first project that the user interacts with
#### Issues
- [x] the onboarding should not be completed until the user uses all the 4 features of the app included in the checklist
- [x] the checkbox size in the checklist needs to match the other check boxes present in the app
- [x] the task tooltip text present in the bottom needs to center aligned
- [x] the task tooltip height should not be fixed 

### 2. Gen UI Plugin Updates
#### P0: Bugs
- [x] figma recently launched an update. so the plugin works in Figma Beta, figma web but not on the main app; if it doesn’t work in the updated windows app as well, diagnose and fix the issue
- [x] It works on some frames but not others (ex: works on the small frame [here](https://www.figma.com/design/sdUDl5NOP9Ef5N4LkybRvY/Untitled?node-id=0-1&t=Vzo3MivOSk7ut0ts-1) but not the large one)

#### P1: Features
- [x] select multiple frames to auto-animate
    - [x] convert data for 1 node to get all styles
    - [x] use the rest of the frames as imgs to know what the flow should be
    
- [x] use anthropic instead of google’s free model → 3.5 sonnet not 3.7
    - [x] api is currently exposed; make it secure
    
- [x] ui changes:
    - [x] rn, if i hover over the pink section of the panel the video appears. but it should only appear when i hover over the green section, the button
    - [x] join discord [link in figma]
    - [x] make the iframe take up max width/height based on what is larger
    - [x] change text for the empty state and add animation [link to animation in figma]
	
- [x] clean code base: remove everything that is no longer used [except the menu options for language that have been hidden now]
    - [x] i think the entire debug section is useless rn so delete it

### 3. Drawing as Input
- [x] add text (i-ph:text-aa), frame (i-ph:corners-out) and rectangle (i-ph:rectangle) to the header
- [x] Text:
    - [x] add text to the frame on mouse click
    - [x] shortcut: T
    - [x] options:
        - [x] small medium large xl size
        - [x] colors
        - [x] bring back; send to front (⌘+[ and ⌘+])
- [ ] frame:
    - [x] add frame on click + drag to set size; default size is 20 * 20
    - [x] shortcut: F
    - [x] no options
- [ ] rectangle
    - [x] same as frame; only difference is that frame is filled with white by default. rect is stroke only
    - [x] shortcut: R
    - [x] options:
        - [x] fill, no fill
        - [x] colors
        - [x] bring back; send to front (⌘+[ and ⌘+])
- [x] shortcuts should not be activated when using text area
- [ ] frames are groups; select a frame to add as img w all sub elements included; add to chat