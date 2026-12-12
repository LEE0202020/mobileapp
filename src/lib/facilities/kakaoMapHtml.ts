import { colors } from "@/styles/tokens";

// 네이티브 화면과 별도인 WebView 문서에서 카카오 지도 스크립트와 지도 상태를 관리합니다.
export function createKakaoMapHtml(jsKey: string): string {
    const encodedKey = encodeURIComponent(jsKey);

    return `
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8" />
    <meta
        name="viewport"
        content="width=device-width, initial-scale=1"
    />

    <style>
        html, body, #map {
            width: 100%;
            height: 100%;
            margin: 0;
            padding: 0;
            background-color: ${colors.surface};
        }

        .hospital-pin {
            display: block;
            width: 32px;
            height: 40px;
            margin: 0;
            padding: 0;
            border: 0;
            background: transparent;
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
        }

        .hospital-pin svg {
            display: block;
            width: 32px;
            height: 40px;
            overflow: visible;
            filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.22));
        }

        .hospital-pin.is-selected .hospital-pin-center {
            fill: ${colors.banner};
        }

        #map.error {
            box-sizing: border-box;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: ${colors.surface};
            color: ${colors.body};
            font-family: sans-serif;
            text-align: center;
        }
    </style>
</head>

<body>
    <div id="map"></div>

    <script>
        let map = null;
        let facilities = [];
        let selectedFacilityId = null;

        // 현재 지도에 표시 중인 핀을 ID로 보관합니다.
        const overlays = new Map();

        function sendMessage(payload) {
            if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(
                    JSON.stringify(payload)
                );
            }
        }

        function showError(message) {
            const container = document.getElementById("map");

            container.className = "error";
            container.textContent = message;

            sendMessage({
                type: "error",
                message: message
            });
        }

        function getPinColor(facility) {
            if (
                facility.isDeliveryHospital &&
                facility.hasNestepDoctor
            ) {
                return "${colors["map-both"]}";
            }

            return facility.hasNestepDoctor
                ? "${colors["map-nestep"]}"
                : "${colors["map-delivery"]}";
        }

        function renderVisiblePins() {
            if (!map) return;

            const bounds = map.getBounds();
            const visibleIds = new Set();

            facilities.forEach(function (facility) {
                const position = new kakao.maps.LatLng(
                    facility.latitude,
                    facility.longitude
                );

                if (!bounds.contain(position)) return;

                visibleIds.add(facility.id);

                // 이미 표시한 핀은 다시 만들지 않습니다.
                if (overlays.has(facility.id)) return;

                const button = document.createElement("button");

                button.type = "button";
                button.className = "hospital-pin";
                button.classList.toggle("is-selected", facility.id === selectedFacilityId);
                button.style.color = getPinColor(facility);
                button.innerHTML =
                    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40" aria-hidden="true">' +
                    '<path d="M16 1C7.716 1 1 7.716 1 16c0 10 15 23 15 23s15-13 15-23C31 7.716 24.284 1 16 1Z" fill="currentColor" stroke="${colors.surface}" stroke-width="2" stroke-linejoin="round" />' +
                    '<circle class="hospital-pin-center" cx="16" cy="15" r="5" fill="${colors.surface}" />' +
                    '</svg>';
                button.setAttribute("aria-label", facility.name);
                button.title = facility.name;

                button.addEventListener("click", function (event) {
                    event.stopPropagation();
                    kakao.maps.event.preventMap();

                    sendMessage({
                        type: "select",
                        id: facility.id
                    });
                });

                const overlay = new kakao.maps.CustomOverlay({
                    position: position,
                    content: button,
                    clickable: true,
                    xAnchor: 0.5,
                    yAnchor: 1
                });

                overlay.setMap(map);
                overlays.set(facility.id, { overlay: overlay, button: button });
            });

            // 현재 범위에서 벗어나거나 필터에서 제외된 핀 제거
            overlays.forEach(function ({ overlay }, id) {
                if (!visibleIds.has(id)) {
                    overlay.setMap(null);
                    overlays.delete(id);
                }
            });
        }

        window.setSelectedFacility = function (id) {
            const previous = overlays.get(selectedFacilityId);
            if (previous) previous.button.classList.remove("is-selected");

            selectedFacilityId = id;

            const selected = overlays.get(id);
            if (selected) selected.button.classList.add("is-selected");
        };

        // React Native가 병원 데이터를 전달할 때 호출합니다.
        window.setFacilities = function (nextFacilities) {
            overlays.forEach(function ({ overlay }) {
                overlay.setMap(null);
            });

            overlays.clear();
            facilities = nextFacilities;

            renderVisiblePins();
        };

        let locationMarker = null;

        window.zoomMap = function (direction) {
            if (!map) return;

            const nextLevel = Math.max(
                1,
                Math.min(14, map.getLevel() + direction)
            );

            map.setLevel(nextLevel);
        };

        window.updateMyLocation = function (
            latitude,
            longitude,
            moveCenter
        ) {
            if (!map) return;

            const position = new kakao.maps.LatLng(
                latitude,
                longitude
            );

            if (!locationMarker) {
                const dot = document.createElement("div");

                Object.assign(dot.style, {
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    backgroundColor: "${colors["map-nestep"]}",
                    border: "3px solid ${colors.surface}",
                    boxShadow: "0 0 0 5px rgba(60, 121, 200, 0.18)"
                });

                locationMarker = new kakao.maps.CustomOverlay({
                    position: position,
                    content: dot,
                    xAnchor: 0.5,
                    yAnchor: 0.5,
                    zIndex: 10
                });

                locationMarker.setMap(map);
            } else {
                locationMarker.setPosition(position);
            }

            // 평소 위치 갱신은 점만 움직입니다.
            if (moveCenter) {
                map.setLevel(4);
                map.panTo(position);
            }
        };

        const sdk = document.createElement("script");

        sdk.src =
            "https://dapi.kakao.com/v2/maps/sdk.js" +
            "?appkey=${encodedKey}&autoload=false";

        sdk.onload = function () {
            if (!window.kakao || !window.kakao.maps) {
                showError("카카오 지도 SDK를 사용할 수 없습니다.");
                return;
            }

            kakao.maps.load(function () {
                try {
                    map = new kakao.maps.Map(
                        document.getElementById("map"),
                        {
                            center: new kakao.maps.LatLng(
                                37.49795,
                                127.02762
                            ),
                            level: 5
                        }
                    );

                    // 지도 이동과 확대·축소가 끝나면 핀 갱신
                    kakao.maps.event.addListener(
                        map,
                        "idle",
                        renderVisiblePins
                    );

                    // 카카오 지도 click은 드래그가 아닌 빈 곳 탭에서만 발생합니다.
                    kakao.maps.event.addListener(map, "click", function () {
                        sendMessage({ type: "deselect" });
                    });

                    sendMessage({ type: "ready" });
                } catch (error) {
                    showError("지도 생성 오류: " + String(error));
                }
            });
        };

        sdk.onerror = function () {
            showError(
                "카카오 SDK 로딩 실패: 키, 도메인, 네트워크를 확인하세요."
            );
        };

        document.head.appendChild(sdk);
    </script>
</body>
</html>
`;
}