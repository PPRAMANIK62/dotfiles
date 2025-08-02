### BUGS on current progress
#### Layer feature
- [x] when we update the text by double clicking, the text gets updated there, but not in the layers list, there it is still the same
- [x] layer reorder feature
- [ ] the delete or add layer buttons are working correctly. when clicking them the features are taking place correctly, but I need to move my mouse slightly to see the things changing (if a single layer was there, after deletion of that, the ui changes etc.). again the features are all fine, but the ui is not loading till the mouse is moved slightly
- [ ] dragging any text or rectangle node into the frame from outside turns the node to a layer and includes in the frame
	- [ ] cannot click any layer separately in a frame
	- [ ] cannot drag any layer from frame to outside
	- [x] for text node dragged into the frame, the text content is always set to default when we enter into the frame
- [x] rectangle node fill and no-fill toggle is not working, it's working in the layer but not in the separate rectangle node
### Solving Issues
- [ ] move elements within frame
	The NodeResizer component from `@xyflow/react` is designed to work with ReactFlow nodes at the top level, but inside frames, the rectangle layers are nested components that aren't direct ReactFlow nodes. That's why the NodeResizer isn't appearing
- [x] dont show layer panel on click
- [x] bring back and front to the options panel
- [ ] delete as shortcut
- [ ] back and front shortcut bug
#### Other features
- [x] resize nodes with click and drag