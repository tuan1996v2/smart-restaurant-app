export const buildLeafletHtml = (initialLat: number, initialLng: number, isDark: boolean) => `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: ${
      isDark ? '#0F172A' : '#F1F5F9'
    }; }
    /* Dark theme thuần CSS trên tile gốc — 100% Free, không phụ thuộc CartoDB API key */
    .dark-tiles {
      filter: invert(92%) hue-rotate(180deg) brightness(95%) contrast(90%);
    }
    .custom-pin {
      width: 30px;
      height: 30px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(0,0,0,0.35);
    }
    .custom-pin span {
      transform: rotate(45deg);
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-weight: 800;
      font-size: 13px;
      line-height: 1;
    }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.72; }
    .leaflet-control-scale-line {
      background: rgba(255,255,255,0.85) !important;
      border-color: #334155 !important;
      color: #0F172A !important;
      font-size: 9px !important;
      font-weight: 700 !important;
      border-radius: 3px;
    }
    .gps-pulse {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: rgba(37, 99, 235, 0.28);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: pulseRing 2s infinite ease-out;
    }
    .gps-dot {
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: #2563EB;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(0,0,0,0.4);
    }
    @keyframes pulseRing {
      0% { transform: scale(0.85); opacity: 0.95; }
      70% { transform: scale(1.45); opacity: 0.2; }
      100% { transform: scale(0.85); opacity: 0.95; }
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      function postEarly(payload) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }
      if (typeof L === 'undefined') {
        postEarly({ type: 'MAP_LIB_ERR' });
        return;
      }
      // Toàn bộ tile miễn phí 100%, không cần API key hay đăng ký tài khoản:
      // - Vệ tinh (Mặc định): Esri World Imagery + Hybrid Overlay (nhãn đường + địa danh VN)
      // - Đường phố: Esri World Street Map
      // - OSM: OpenStreetMap Standard (kiêm fallback tự động khi Esri lỗi)
      var LAYERS = {
        satellite: {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; Esri World Imagery'
        },
        esri: {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; Esri, HERE, Garmin, OSM'
        },
        osm: {
          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; OpenStreetMap contributors'
        }
      };

      var LABELS_TRANSPORT_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}';
      var LABELS_PLACES_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

      var currentDark = ${isDark ? 'true' : 'false'};
      var currentStyle = 'satellite';
      var errorCount = 0;

      var map = L.map('map', {
        zoomControl: false,
        attributionControl: true
      }).setView([${initialLat}, ${initialLng}], 15);

      L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

      var tileLayer = L.tileLayer(LAYERS.satellite.url, {
        maxZoom: 19,
        attribution: LAYERS.satellite.attribution
      }).addTo(map);

      var transportLabelsLayer = L.tileLayer(LABELS_TRANSPORT_URL, {
        maxZoom: 19,
        opacity: 0.9,
        pane: 'overlayPane'
      });
      var placeLabelsLayer = L.tileLayer(LABELS_PLACES_URL, {
        maxZoom: 19,
        opacity: 0.95,
        pane: 'overlayPane'
      });

      function syncSatelliteLabels() {
        if (currentStyle === 'satellite') {
          if (!map.hasLayer(transportLabelsLayer)) transportLabelsLayer.addTo(map);
          if (!map.hasLayer(placeLabelsLayer)) placeLabelsLayer.addTo(map);
        } else {
          if (map.hasLayer(transportLabelsLayer)) map.removeLayer(transportLabelsLayer);
          if (map.hasLayer(placeLabelsLayer)) map.removeLayer(placeLabelsLayer);
        }
      }
      syncSatelliteLabels();

      function syncTileFilter() {
        var pane = map.getPane('tilePane');
        if (!pane) return;
        if (currentDark && currentStyle !== 'satellite') {
          pane.classList.add('dark-tiles');
        } else {
          pane.classList.remove('dark-tiles');
        }
      }
      syncTileFilter();

      // Tự động fallback sang OSM nếu tile hiện tại gặp lỗi mạng liên tiếp
      tileLayer.on('tileerror', function () {
        errorCount++;
        if (errorCount >= 4 && currentStyle !== 'osm') {
          currentStyle = 'osm';
          errorCount = 0;
          tileLayer.setUrl(LAYERS.osm.url);
          syncSatelliteLabels();
          syncTileFilter();
          post({ type: 'TILE_FALLBACK', layer: 'osm' });
        }
      });

      var markers = { A: null, B: null };
      var myLocationRing = null;
      var myLocationDot = null;
      var routeOutline = null;
      var routeLine = null;
      var straightLine = null;

      function post(payload) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      function createPinIcon(label, color) {
        return L.divIcon({
          className: '',
          html: '<div class="custom-pin" style="background:' + color + ';"><span>' + label + '</span></div>',
          iconSize: [30, 30],
          iconAnchor: [15, 30],
          popupAnchor: [0, -30]
        });
      }

      function getRouteColor() {
        return currentStyle === 'satellite' ? '#38BDF8' : '#4F46E5';
      }

      map.on('click', function (e) {
        post({ type: 'MAP_CLICK', lat: e.latlng.lat, lng: e.latlng.lng });
      });
      map.on('mousedown', function () {
        post({ type: 'MAP_INTERACT' });
      });
      map.on('dragstart', function () {
        post({ type: 'MAP_INTERACT' });
      });

      window.__MAP_API__ = {
        setTheme: function (dark) {
          currentDark = !!dark;
          document.body.style.background = currentDark ? '#0F172A' : '#F1F5F9';
          syncTileFilter();
        },
        setMapLayer: function (styleKey) {
          if (!LAYERS[styleKey]) return;
          currentStyle = styleKey;
          errorCount = 0;
          tileLayer.setUrl(LAYERS[styleKey].url);
          syncSatelliteLabels();
          syncTileFilter();
          if (routeLine) {
            routeLine.setStyle({ color: getRouteColor() });
          }
        },
        setMarker: function (slot, lat, lng, title) {
          var color = slot === 'A' ? '#4F46E5' : '#EF4444';
          if (markers[slot]) {
            markers[slot].setLatLng([lat, lng]);
          } else {
            var m = L.marker([lat, lng], {
              icon: createPinIcon(slot, color),
              draggable: true
            }).addTo(map);
            m.on('dragend', function (ev) {
              var pos = ev.target.getLatLng();
              post({ type: 'MARKER_DRAG', slot: slot, lat: pos.lat, lng: pos.lng });
            });
            m.on('click', function () {
              post({ type: 'MARKER_CLICK', slot: slot, lat: m.getLatLng().lat, lng: m.getLatLng().lng });
            });
            markers[slot] = m;
          }
          if (title) {
            markers[slot].bindPopup('<b>Điểm ' + slot + '</b><br/>' + title);
          }
        },
        removeMarker: function (slot) {
          if (markers[slot]) {
            map.removeLayer(markers[slot]);
            markers[slot] = null;
          }
        },
        drawRoute: function (coords, straightPair) {
          if (routeOutline) { map.removeLayer(routeOutline); routeOutline = null; }
          if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
          if (straightLine) { map.removeLayer(straightLine); straightLine = null; }
          if (straightPair && straightPair.length === 2) {
            straightLine = L.polyline(straightPair, {
              color: currentStyle === 'satellite' ? '#F8FAFC' : '#94A3B8',
              weight: 2.5,
              dashArray: '6, 8',
              opacity: 0.8
            }).addTo(map);
          }
          if (coords && coords.length > 1) {
            routeOutline = L.polyline(coords, {
              color: '#FFFFFF',
              weight: 8,
              opacity: 0.9,
              lineCap: 'round',
              lineJoin: 'round'
            }).addTo(map);
            routeLine = L.polyline(coords, {
              color: getRouteColor(),
              weight: 5,
              opacity: 0.96,
              lineCap: 'round',
              lineJoin: 'round'
            }).addTo(map);
            map.fitBounds(routeLine.getBounds(), { padding: [54, 54] });
          } else if (straightPair && straightPair.length === 2) {
            map.fitBounds(L.latLngBounds(straightPair), { padding: [54, 54] });
          }
        },
        clearRoute: function () {
          if (routeOutline) { map.removeLayer(routeOutline); routeOutline = null; }
          if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
          if (straightLine) { map.removeLayer(straightLine); straightLine = null; }
        },
        flyTo: function (lat, lng, zoom) {
          map.flyTo([lat, lng], zoom || 15, { duration: 0.6 });
        },
        fitAll: function () {
          var pts = [];
          if (markers.A) pts.push(markers.A.getLatLng());
          if (markers.B) pts.push(markers.B.getLatLng());
          if (pts.length === 0 && myLocationDot) pts.push(myLocationDot.getLatLng());
          if (pts.length === 2) {
            map.fitBounds(L.latLngBounds(pts), { padding: [56, 56] });
          } else if (pts.length === 1) {
            map.flyTo(pts[0], 16, { duration: 0.5 });
          }
        },
        zoomIn: function () { map.zoomIn(); },
        zoomOut: function () { map.zoomOut(); },
        showMyLocation: function (lat, lng, accuracy, shouldFly) {
          if (myLocationRing) { map.removeLayer(myLocationRing); myLocationRing = null; }
          if (myLocationDot) { map.removeLayer(myLocationDot); myLocationDot = null; }
          myLocationRing = L.circle([lat, lng], {
            radius: Math.max(accuracy || 35, 20),
            color: '#38BDF8',
            fillColor: '#3B82F6',
            fillOpacity: 0.18,
            weight: 1.5
          }).addTo(map);
          myLocationDot = L.marker([lat, lng], {
            icon: L.divIcon({
              className: '',
              html: '<div class="gps-pulse"><div class="gps-dot"></div></div>',
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            }),
            interactive: false,
            zIndexOffset: 900
          }).addTo(map);
          if (shouldFly !== false) {
            map.flyTo([lat, lng], 16, { duration: 0.6 });
          }
        },
        locateMe: function (silent) {
          if (!navigator.geolocation) {
            post({ type: 'GEO_ERR', code: 2, message: 'Thiết bị không hỗ trợ Geolocation', silent: !!silent });
            return;
          }
          var handleSuccess = function (pos) {
            var lat = pos.coords.latitude;
            var lng = pos.coords.longitude;
            var acc = pos.coords.accuracy || 35;
            window.__MAP_API__.showMyLocation(lat, lng, acc, !silent || (!markers.A && !markers.B));
            post({ type: 'GEO_OK', lat: lat, lng: lng, accuracy: acc, silent: !!silent });
          };
          navigator.geolocation.getCurrentPosition(
            handleSuccess,
            function (err) {
              // Fallback tự động sang chế độ Wifi/Cell (enableHighAccuracy: false) khi GPS yếu/timeout trong nhà
              if (err && (err.code === 2 || err.code === 3)) {
                navigator.geolocation.getCurrentPosition(
                  handleSuccess,
                  function (err2) {
                    post({
                      type: 'GEO_ERR',
                      code: (err2 && err2.code) || err.code || 2,
                      message: (err2 && err2.message) || (err && err.message) || 'Không lấy được vị trí GPS',
                      silent: !!silent
                    });
                  },
                  { enableHighAccuracy: false, timeout: 6500, maximumAge: 60000 }
                );
                return;
              }
              post({
                type: 'GEO_ERR',
                code: (err && err.code) || 1,
                message: (err && err.message) || 'Từ chối quyền định vị GPS',
                silent: !!silent
              });
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
          );
        }
      };

      post({ type: 'MAP_READY' });
    })();
  </script>
</body>
</html>
`;
