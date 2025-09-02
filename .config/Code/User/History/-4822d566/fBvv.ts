export const INJECTION_SCRIPTS = `
          let isSelectionMode = false;
          let isAnimationMode = false;
          let selectedElement = null;
          let hoveredElement = null;
          let currentNodeId = null;
          let animatableElements = [];
          let controlsElements = [];

          // Add state to track if we've fetched stories
          let storiesFetched = false;

          // Add state for HMR detection
          let hmrSupported = false;
          let viteHmrClient = null;

          // Create and inject styles
          const style = document.createElement('style');
          style.textContent = \`
            .fiddle-selected {
              outline: 1px solid blue !important;
            }
            .fiddle-hovered {
              outline: 1px dashed blue !important;
            }
            .fiddle-animatable {
              outline: 1px solid blue !important;
              position: relative;
            }
            .fiddle-controls {
              position: absolute;
              right: 0;
              bottom: 0;
              background: #171717;
              color: white;
              padding: 2px 6px;
              border-radius: 4px;
              font-size: 12px;
              z-index: 1000;
              cursor: pointer;
              opacity: 0;
              transition: opacity 0.2s ease;
              display: flex;
              align-items: center;
              justify-content: center;
              width: 24px;
              height: 24px;
            }
            .fiddle-animatable:hover .fiddle-controls {
              opacity: 1;
            }
            .fiddle-loading {
              pointer-events: none !important;
              position: relative !important;
            }
            .fiddle-loading::after {
              content: '';
              position: absolute;
              inset: 0;
              background-color: rgba(75, 75, 75, 0.5);
              animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
              z-index: 1000;
            }
            @keyframes pulse {
              0%, 100% {
                opacity: 0.5;
              }
              50% {
                opacity: 0.2;
              }
            }
          \`;
          document.head.appendChild(style);

          // Hot update functions
          function hotUpdateCSS(filePath, content) {
            try {
              // Find existing style tag for this file or create new one
              let styleTag = document.querySelector(\`style[data-file-path="\${filePath}"]\`);

              if (!styleTag) {
                // Create new style tag
                styleTag = document.createElement('style');
                styleTag.setAttribute('data-file-path', filePath);
                document.head.appendChild(styleTag);
              }

              // Update the CSS content
              styleTag.textContent = content;
              console.log(\`✅ Hot updated CSS: \${filePath}\`);
              return true;
            } catch (error) {
              console.error(\`❌ Failed to hot update CSS \${filePath}:\`, error);
              return false;
            }
          }

          function hotUpdateHTML(content) {
            try {
              // Parse the new HTML content
              const parser = new DOMParser();
              const newDoc = parser.parseFromString(content, 'text/html');

              // Update the body content while preserving scripts and styles
              const currentBody = document.body;
              const newBody = newDoc.body;

              if (newBody && currentBody) {
                // Save current scripts and styles
                const existingScripts = Array.from(currentBody.querySelectorAll('script[data-file-path], script[src*="injection"]'));
                const existingStyles = Array.from(document.head.querySelectorAll('style[data-file-path]'));

                // Update body content
                currentBody.innerHTML = newBody.innerHTML;

                // Re-append preserved scripts and styles
                existingScripts.forEach(script => {
                  if (script.parentNode) {
                    currentBody.appendChild(script);
                  }
                });

                console.log('✅ Hot updated HTML content');
                return true;
              }
              return false;
            } catch (error) {
              console.error('❌ Failed to hot update HTML:', error);
              return false;
            }
          }

          // Initialize HMR detection
          function initializeHMRDetection() {
            // Check if Vite HMR is available
            if (window.__vite_plugin_react_preamble_installed__ || window.import?.meta?.hot) {
              hmrSupported = true;
              console.log('🔥 Vite HMR detected');

              // Try to access Vite's HMR client
              if (window.import?.meta?.hot) {
                viteHmrClient = window.import.meta.hot;

                // Listen for HMR updates
                viteHmrClient.on('vite:beforeUpdate', () => {
                  console.log('🔄 HMR update starting...');
                });

                viteHmrClient.on('vite:afterUpdate', () => {
                  console.log('✅ HMR update completed');
                  (window.top || window.parent).postMessage({
                    type: 'HMR_UPDATE_SUCCESS'
                  }, '*');
                });

                viteHmrClient.on('vite:error', (error) => {
                  console.error('❌ HMR update failed:', error);
                  (window.top || window.parent).postMessage({
                    type: 'HMR_UPDATE_FAILED',
                    error: error.message
                  }, '*');
                });
              }
            }

            // Check for other HMR systems (webpack, etc.)
            if (window.module?.hot || window.__webpack_require__?.hmr) {
              hmrSupported = true;
              console.log('🔥 Webpack HMR detected');
            }

            // Notify parent about HMR capability
            (window.top || window.parent).postMessage({
              type: 'HMR_CAPABILITY_DETECTED',
              supported: hmrSupported
            }, '*');
          }

          // Add function to fetch Storybook stories
          async function fetchStorybookStories() {
            if (storiesFetched) {
              console.log('Stories already fetched, skipping...');
              return;
            }

            try {
              // Add cache-busting parameter to prevent browser caching
              const timestamp = Date.now();
              const response = await fetch(\`./index.json?t=\${timestamp}\`, {
                cache: 'no-cache'
              });
              if (!response.ok) throw new Error(\`HTTP \${response.status}\`);

              const data = await response.json();

              (window.top || window.parent).postMessage({
                type: 'STORYBOOK_STORIES_LOADED',
                stories: Object.values(data.entries)
              }, '*');

              storiesFetched = true;
            } catch (error) {
              console.error('Error fetching Storybook stories:', error);
              (window.top || window.parent).postMessage({
                type: 'STORYBOOK_STORIES_ERROR',
                error: error.message
              }, '*');
            }
          }

          window.addEventListener('message', function(event) {
            if (event.source !== window.parent) return;

            if (event.data?.type === 'SELECTION_MODE_CHANGE') {
              isSelectionMode = event.data.enabled;
              currentNodeId = event.data.nodeId;

              // Check if we're in animation mode specifically
              isAnimationMode = event.data.selectionType === 'animate';

              // Clear any existing selection when mode changes
              if (!isSelectionMode && selectedElement) {
                selectedElement.classList.remove('fiddle-selected');
                selectedElement = null;
              }

              // Handle animation mode
              if (isAnimationMode) {
                setupAnimationMode();
              } else {
                cleanupAnimationMode();
              }
            }

            if (event.data?.type === 'CLEAR_SELECTION') {
              if (selectedElement) {
                selectedElement.classList.remove('fiddle-selected');
                selectedElement = null;
              }
            }

            if (event.data?.type === 'UPDATE_ANIMATION') {
              const { configId, elementId, params } = event.data.payload;
              const targetElement = document.querySelector(\`[data-config-id="\${configId || elementId}"]\`);

              if (targetElement) {
                const updateEvent = new CustomEvent('animation:update', {
                  detail: params
                });
                targetElement.dispatchEvent(updateEvent);
              }
            }

            if (event.data?.type === 'SET_LOADING_STATE') {
              const { loading } = event.data;
              if (selectedElement instanceof HTMLElement) {
                if (loading) {
                  selectedElement.classList.add('fiddle-loading');
                  selectedElement.classList.remove('fiddle-selected');
                } else {
                  selectedElement.classList.remove('fiddle-loading');
                }
              }
            }

            // Add handler for fetching stories
            if (event.data?.type === 'FETCH_STORYBOOK_STORIES') {
              fetchStorybookStories();
            }

            if (event.data?.type === 'RESET_STORYBOOK_FETCH') {
              storiesFetched = false;
              fetchStorybookStories();
            }

            // Handle hot update requests for specific file types
            if (event.data?.type === 'HOT_UPDATE_FILE') {
              const { filePath, content, fileType } = event.data;
              console.log(\`🔥 Hot updating \${fileType} file: \${filePath}\`);

              try {
                let success = false;

                if (fileType === 'css') {
                  success = hotUpdateCSS(filePath, content);
                } else if (fileType === 'html') {
                  success = hotUpdateHTML(content);
                } else if (fileType === 'js' || fileType === 'ts' || fileType === 'jsx' || fileType === 'tsx') {
                  // For JS/TS files, try to use existing HMR if available
                  if (hmrSupported && viteHmrClient) {
                    console.log('🔄 Delegating to Vite HMR for JS/TS update');
                    // Let Vite handle JS/TS updates
                    success = true;
                  } else {
                    // No HMR available, will need to reload
                    success = false;
                  }
                }

                if (success) {
                  (window.top || window.parent).postMessage({
                    type: 'HOT_UPDATE_SUCCESS',
                    filePath
                  }, '*');
                } else {
                  (window.top || window.parent).postMessage({
                    type: 'HOT_UPDATE_FAILED',
                    filePath,
                    reason: 'Hot update not supported for this file type'
                  }, '*');
                }
              } catch (error) {
                console.error('❌ Hot update failed:', error);
                (window.top || window.parent).postMessage({
                  type: 'HOT_UPDATE_FAILED',
                  filePath,
                  error: error.message
                }, '*');
              }
            }
          });

          // Add hover handlers
          document.addEventListener('mouseover', function(event) {
            if (!isSelectionMode) return;

            const target = event.target;
            if (!(target instanceof HTMLElement)) return;

            // Clear previous hover if exists
            if (hoveredElement && hoveredElement !== selectedElement) {
              hoveredElement.classList.remove('fiddle-hovered');
            }

            // Don't hover the selected element
            if (target !== selectedElement) {
              hoveredElement = target;
              target.classList.add('fiddle-hovered');

              // Send hover data to parent
              window.parent.postMessage({
                type: 'HOVER_ELEMENT',
                data: {
                  element: target.tagName.toLowerCase(),
                  id: target.id || 'no-id',
                  classes: Array.from(target.classList).join(' ') || 'no-classes',
                  text: target.textContent?.trim().substring(0, 50) || 'no-text',
                  path: getElementPath(target)
                }
              }, '*');
            }
          });

          document.addEventListener('mouseout', function(event) {
            if (!isSelectionMode) return;

            const target = event.target;
            if (!(target instanceof HTMLElement)) return;

            if (target === hoveredElement && target !== selectedElement) {
              target.classList.remove('fiddle-hovered');
              hoveredElement = null;
            }
          });

          // Add click handler for selection
          document.addEventListener('click', function(event) {
            if (!isSelectionMode) return;
            event.preventDefault();

            // Clear previous selection
            if (selectedElement) {
              selectedElement.classList.remove('fiddle-selected');
            }

            const target = event.target;
            if (target instanceof HTMLElement) {
              // Clear hover state if this was the hovered element
              if (hoveredElement === target) {
                target.classList.remove('fiddle-hovered');
                hoveredElement = null;
              }

              selectedElement = target;
              target.classList.add('fiddle-selected');

              // Get element position relative to iframe
              const rect = target.getBoundingClientRect();

              // Build JSX-like string
              let jsx = '<' + target.tagName.toLowerCase();

              // Check if we're in a React environment by looking for React-specific properties
              const isReactEnvironment = !!(
                document.querySelector('[data-reactroot]') ||
                window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ||
                Array.from(document.querySelectorAll('*')).some(el =>
                  Object.keys(el).some(key => key.startsWith('__react'))
                )
              );

              if (target.id) {
                jsx += ' id="' + target.id + '"';
              }
              if (target.className) {
                // Use appropriate attribute based on environment
                jsx += isReactEnvironment
                  ? ' className="' + target.className + '"'
                  : ' class="' + target.className + '"';
              }

              jsx += '>' + (target.textContent?.trim() || '') + '</' + target.tagName.toLowerCase() + '>';

              // Get stylesheet rules
              const styles = [];
              Array.from(document.styleSheets).forEach(sheet => {
                try {
                  Array.from(sheet.cssRules).forEach(rule => {
                    if (rule instanceof CSSStyleRule && target.matches(rule.selectorText)) {
                      styles.push(\`\${rule.selectorText} { \${rule.style.cssText} }\`);
                    }
                  });
                } catch (e) {
                  // Skip cross-origin stylesheets
                }
              });

              console.log('styles', styles)

              window.parent.postMessage({
                type: 'ELEMENT_SELECTED',
                element: {
                  jsx,
                  styles,
                  position: rect,
                  nodeId: currentNodeId
                }
              }, '*');
            }
          });

          // Helper to get unique path to element
          function getElementPath(element) {
            const path = [];
            let current = element;

            while (current && current !== document.body) {
              let selector = current.tagName.toLowerCase();
              if (current.id) {
                selector += '#' + current.id;
              } else if (current.className) {
                selector += '.' + current.className.split(' ').join('.');
              }
              path.unshift(selector);
              current = current.parentElement;
            }

            return path.join(' > ');
          }

          // Add Vite error overlay observer
          document.addEventListener('DOMContentLoaded', function() {
            function handleErrorOverlay(overlay) {
              if (!(overlay instanceof Element) || !overlay.shadowRoot) {
                console.warn('Invalid error overlay or no shadow root');
                return;
              }

              const shadow = overlay.shadowRoot;
              const messageEl = shadow.querySelector('pre.message');
              const fileEl = shadow.querySelector('pre.file');

              if (!messageEl) {
                console.warn('No message element found in error overlay');
                return;
              }

              const errorMsg = messageEl.innerText.trim() || 'Unknown build error';
              const fileInfo = fileEl ? fileEl.innerText.trim() : 'No file info';

              console.warn('Vite Build Error:', {
                message: errorMsg,
                file: fileInfo,
                timestamp: Date.now()
              });

              window.parent.postMessage({
                type: 'VITE_BUILD_ERROR',
                error: {
                  type: 'vite-build',
                  message: errorMsg,
                  file: fileInfo,
                  timestamp: Date.now()
                }
              }, '*');
            }

            const observer = new MutationObserver((mutations) => {
              mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                  if (
                    node instanceof Element &&
                    node.tagName.toLowerCase() === 'vite-error-overlay'
                  ) {
                    // Give shadow DOM time to attach
                    setTimeout(() => handleErrorOverlay(node), 100);
                  }
                });
              });
            });

            const target = document.body;
            if (target instanceof Node) {
              observer.observe(target, { childList: true, subtree: true });
            } else {
              console.warn('Cannot observe - target is not a Node:', target);
            }
          });

          function initializeAnimatableElements() {
            const elements = document.querySelectorAll('[data-config-id]');

            elements.forEach(element => {
              if (element instanceof HTMLElement) {
                element.style.position = element.style.position === 'static' ? 'relative' : element.style.position;
              }
            });
          }

          function setupAnimationMode() {
            // First, look for elements that already have data-config-id
            let elements = Array.from(document.querySelectorAll('[data-config-id]'));

            // If no elements with data-config-id exist, and we have a selected element, make it animatable
            if (elements.length === 0 && selectedElement && selectedElement instanceof HTMLElement) {
              // Generate a unique identifier for the selected element
              let elementId = selectedElement.dataset.configId || selectedElement.id;
              if (!elementId) {
                const tagName = selectedElement.tagName.toLowerCase();
                const text = selectedElement.textContent?.trim().substring(0, 20) || '';
                const index = Array.from(selectedElement.parentNode?.children || []).indexOf(selectedElement);
                elementId = \`\${tagName}-\${text.replace(/[^a-zA-Z0-9]/g, '')}-\${index}\`;
                selectedElement.dataset.configId = elementId;
              }
              elements = [selectedElement];
            }

            elements.forEach(element => {
              if (element instanceof HTMLElement) {
                element.classList.add('fiddle-animatable');

                // Ensure element has a config ID
                let configId = element.dataset.configId;
                if (!configId) {
                  const tagName = element.tagName.toLowerCase();
                  const text = element.textContent?.trim().substring(0, 20) || '';
                  const index = Array.from(element.parentNode?.children || []).indexOf(element);
                  configId = \`\${tagName}-\${text.replace(/[^a-zA-Z0-9]/g, '')}-\${index}\`;
                  element.dataset.configId = configId;
                }

                // Create controls div with icon
                const controls = document.createElement('div');
                controls.className = 'fiddle-controls';
                // Use a settings/gear icon (⚙️) or controls icon (🎛️)
                controls.innerHTML = '⚙️';
                controls.dataset.forConfigId = configId;

                // Add click handler for controls
                controls.addEventListener('click', function(e) {
                  e.stopPropagation();
                  const rect = element.getBoundingClientRect();
                  window.parent.postMessage({
                    type: 'ANIMATION_ELEMENT_SELECTED',
                    element: {
                      configId: configId,
                      position: rect,
                      nodeId: currentNodeId
                    }
                  }, '*');
                });

                element.appendChild(controls);

                // Store references
                animatableElements.push(element);
                controlsElements.push(controls);
              }
            });

            // Animation mode setup complete
          }

          // Function to clean up animation mode
          function cleanupAnimationMode() {
            // Remove classes and controls
            animatableElements.forEach(element => {
              element.classList.remove('fiddle-animatable');
            });

            controlsElements.forEach(control => {
              if (control.parentNode) {
                control.parentNode.removeChild(control);
              }
            });

            // Clear arrays
            animatableElements = [];
            controlsElements = [];
          }

          // When initializing
          function initializeAnimations() {
            if (window.__vite__) {
              initializeAnimatableElements();
            } else {
              window.addEventListener('load', initializeAnimatableElements);
            }
          }

          // Call initialization after FIDDLE_INJECTION_READY
          window.parent.postMessage({ type: 'FIDDLE_INJECTION_READY' }, '*');
          initializeAnimations();

          // Initialize HMR detection
          initializeHMRDetection();

          // Reset storiesFetched flag on page load to ensure fresh fetching
          document.addEventListener('DOMContentLoaded', function() {
            storiesFetched = false;
          });

          // Try to fetch stories on load
          if (window.location.pathname === '/iframe.html') {
            fetchStorybookStories();
          }
  `;
