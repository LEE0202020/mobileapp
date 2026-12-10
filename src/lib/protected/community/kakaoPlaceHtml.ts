import { toScriptValue } from '@/lib/kakaoMap';
import { colors } from '@/styles/tokens';

export { getKakaoMapJsKey, KAKAO_WEBVIEW_BASE_URL } from '@/lib/kakaoMap';

/**
 * 커뮤니티 장소 첨부에 쓰는 카카오 지도 WebView 문서.
 * 웹 버전(frontapp PlaceSearch·PostPlaceMap)과 같은 SDK(services 포함)와 지도 레벨을 씁니다.
 */

const MAP_LEVEL = 3;

/** WebView → 앱으로 보내는 메시지 */
export type KakaoPlaceMessage =
    | { type: 'ready' }
    | { type: 'error'; message: string }
    | { type: 'results'; requestId: number; places: KakaoPlaceResult[] }
    | { type: 'empty'; requestId: number }
    | { type: 'searchError'; requestId: number };

/** 카카오 장소 검색 결과 중 쓰는 값 */
export interface KakaoPlaceResult {
    id: string;
    place_name: string;
    address_name: string;
    road_address_name: string;
    x: string;
    y: string;
}


const createDocument = (jsKey: string, body: string, onLoad: string) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
html, body, #map { width: 100%; height: 100%; margin: 0; padding: 0; }
</style>
</head>
<body>
${body}
<script>
function send(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
}
window.onerror = function (msg, src, line) {
    send({ type: "error", message: "스크립트 오류: " + msg + " (" + (src || "") + ":" + line + ") origin=" + location.origin });
};
var sdk = document.createElement("script");
sdk.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + ${toScriptValue(encodeURIComponent(jsKey))} + "&autoload=false&libraries=services";
sdk.onload = function () {
    if (!window.kakao || !window.kakao.maps) {
        send({ type: "error", message: "카카오 지도 SDK를 사용할 수 없습니다." });
        return;
    }
    window.kakao.maps.load(function () {
        try {
${onLoad}
            send({ type: "ready" });
        } catch (error) {
            send({ type: "error", message: String(error) });
        }
    });
};
sdk.onerror = function () {
    send({ type: "error", message: "카카오 SDK 로딩 실패: 키, 도메인 인증, 네트워크를 확인하세요." });
};
document.head.appendChild(sdk);
</script>
</body>
</html>`;

/**
 * 화면에 보이지 않는 장소 검색용 문서.
 * 앱에서 window.searchPlaces(requestId, query) 를 호출하면 결과를 postMessage 로 돌려줍니다.
 */
export const createPlaceSearchHtml = (jsKey: string) =>
    createDocument(
        jsKey,
        '',
        `
            var services = window.kakao.maps.services;
            var places = new services.Places();
            window.searchPlaces = function (requestId, query) {
                places.keywordSearch(query, function (found, status) {
                    if (status === services.Status.OK) {
                        send({
                            type: "results",
                            requestId: requestId,
                            places: found.map(function (item) {
                                return {
                                    id: item.id,
                                    place_name: item.place_name,
                                    address_name: item.address_name,
                                    road_address_name: item.road_address_name,
                                    x: item.x,
                                    y: item.y
                                };
                            })
                        });
                    } else if (status === services.Status.ZERO_RESULT) {
                        send({ type: "empty", requestId: requestId });
                    } else {
                        send({ type: "searchError", requestId: requestId });
                    }
                });
            };`,
    );

/** 선택한 장소를 지도 정중앙에 핀과 함께 보여 주는 문서. 핀의 아래 꼭짓점이 좌표를 가리킵니다. */
export const createPlaceMapHtml = (jsKey: string, place: { name: string; latitude: number; longitude: number }) =>
    createDocument(
        jsKey,
        '<div id="map"></div>',
        `
            var maps = window.kakao.maps;
            var place = ${toScriptValue(place)};
            var position = new maps.LatLng(place.latitude, place.longitude);
            var map = new maps.Map(document.getElementById("map"), { center: position, level: ${MAP_LEVEL} });
            var pin = document.createElement("div");
            pin.innerHTML =
                '<svg viewBox="0 0 32 40" width="32" height="40" style="display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.25))">' +
                '<path d="M16 1C7.716 1 1 7.716 1 16c0 10 15 23 15 23s15-13 15-23C31 7.716 24.284 1 16 1Z" fill="${colors.brand}" stroke="#fff" stroke-width="2"/>' +
                '<circle cx="16" cy="15" r="5" fill="#fff"/></svg>';
            new maps.CustomOverlay({ position: position, content: pin, xAnchor: 0.5, yAnchor: 1, clickable: false }).setMap(map);`,
    );
