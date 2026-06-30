<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CRUD System</title>
    <link rel="stylesheet" href="styles.css" />
</head>
<body>
    <div class="app-shell">
        <header>
            <h1>CRUD System</h1>
            <p>Use the form to add or edit records, then search/filter to see results instantly.</p>
        </header>

        <section class="panel top-panel">
            <div class="search-group">
                <input id="searchInput" type="search" placeholder="Search by name, category, description..." autocomplete="off" />
                <select id="filterCategory">
                    <option value="">All categories</option>
                </select>
            </div>
            <div id="message" class="message"></div>
        </section>

        <section class="panel form-panel">
            <h2 id="formTitle">Add Record</h2>
            <form id="recordForm">
                <input type="hidden" id="recordId" name="id" value="" />
                <label>
                    Name
                    <input id="nameInput" name="name" type="text" required />
                </label>
                <label>
                    Category
                    <input id="categoryInput" name="category" type="text" required />
                </label>
                <label>
                    Description
                    <textarea id="descriptionInput" name="description" rows="3"></textarea>
                </label>
                <div class="form-actions">
                    <button type="submit">Save</button>
                    <button type="button" id="cancelEdit" class="secondary">Cancel</button>
                </div>
            </form>
        </section>

        <section class="panel list-panel">
            <h2>Records</h2>
            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th>Created</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="recordsTableBody"></tbody>
                </table>
            </div>
        </section>
    </div>

    <script src="script.js"></script>
<!-- Code injected by live-server -->
<script>
	// <![CDATA[  <-- For SVG support
	if ('WebSocket' in window) {
		(function () {
			function refreshCSS() {
				var sheets = [].slice.call(document.getElementsByTagName("link"));
				var head = document.getElementsByTagName("head")[0];
				for (var i = 0; i < sheets.length; ++i) {
					var elem = sheets[i];
					var parent = elem.parentElement || head;
					parent.removeChild(elem);
					var rel = elem.rel;
					if (elem.href && typeof rel != "string" || rel.length == 0 || rel.toLowerCase() == "stylesheet") {
						var url = elem.href.replace(/(&|\?)_cacheOverride=\d+/, '');
						elem.href = url + (url.indexOf('?') >= 0 ? '&' : '?') + '_cacheOverride=' + (new Date().valueOf());
					}
					parent.appendChild(elem);
				}
			}
			var protocol = window.location.protocol === 'http:' ? 'ws://' : 'wss://';
			var address = protocol + window.location.host + window.location.pathname + '/ws';
			var socket = new WebSocket(address);
			socket.onmessage = function (msg) {
				if (msg.data == 'reload') window.location.reload();
				else if (msg.data == 'refreshcss') refreshCSS();
			};
			if (sessionStorage && !sessionStorage.getItem('IsThisFirstTime_Log_From_LiveServer')) {
				console.log('Live reload enabled.');
				sessionStorage.setItem('IsThisFirstTime_Log_From_LiveServer', true);
			}
		})();
	}
	else {
		console.error('Upgrade your browser. This Browser is NOT supported WebSocket for Live-Reloading.');
	}
	// ]]>
</script>
</body>
</html>
