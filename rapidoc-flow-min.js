/*!
 * @license
 * rapidoc v16.3.0+master.0dfaaed
 * (c) 2027 Mrinmoy Majumdar <mrin9@yahoo.com>
 * SPDX-License-Identifier: MIT
 * Bundled third-party code and its licenses: rapidoc-flow-min.js.LICENSE.txt
 */
var Et=globalThis,sr=Et.ShadowRoot&&(Et.ShadyCSS===void 0||Et.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ir=Symbol(),fn=new WeakMap,hn=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==ir)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(sr&&e===void 0){let r=t!==void 0&&t.length===1;r&&(e=fn.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),r&&fn.set(t,e))}return e}toString(){return this.cssText}},Ot=e=>new hn(typeof e=="string"?e:e+"",void 0,ir),Rt=(e,...t)=>new hn(e.length===1?e[0]:t.reduce((r,n,o)=>r+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(n)+e[o+1],e[0]),e,ir),ji=(e,t)=>{if(sr)e.adoptedStyleSheets=t.map(r=>r instanceof CSSStyleSheet?r:r.styleSheet);else for(let r of t){let n=document.createElement("style"),o=Et.litNonce;o!==void 0&&n.setAttribute("nonce",o),n.textContent=r.cssText,e.appendChild(n)}},mn=sr?e=>e:e=>e instanceof CSSStyleSheet?(t=>{let r="";for(let n of t.cssRules)r+=n.cssText;return Ot(r)})(e):e,{is:Ti,defineProperty:_i,getOwnPropertyDescriptor:zi,getOwnPropertyNames:Pi,getOwnPropertySymbols:Ui,getPrototypeOf:Mi}=Object,jt=globalThis,gn=jt.trustedTypes,Li=gn?gn.emptyScript:"",Ni=jt.reactiveElementPolyfillSupport,dt=(e,t)=>e,Tt={toAttribute(e,t){switch(t){case Boolean:e=e?Li:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let r=e;switch(t){case Boolean:r=e!==null;break;case Number:r=e===null?null:Number(e);break;case Object:case Array:try{r=JSON.parse(e)}catch{r=null}}return r}},ar=(e,t)=>!Ti(e,t),yn={attribute:!0,type:String,converter:Tt,reflect:!1,useDefault:!1,hasChanged:ar};Symbol.metadata??=Symbol("metadata"),jt.litPropertyMetadata??=new WeakMap;var Ge=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=yn){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let r=Symbol(),n=this.getPropertyDescriptor(e,r,t);n!==void 0&&_i(this.prototype,e,n)}}static getPropertyDescriptor(e,t,r){let{get:n,set:o}=zi(this.prototype,e)??{get(){return this[t]},set(s){this[t]=s}};return{get:n,set(s){let i=n?.call(this);o?.call(this,s),this.requestUpdate(e,i,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??yn}static _$Ei(){if(this.hasOwnProperty(dt("elementProperties")))return;let e=Mi(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(dt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(dt("properties"))){let t=this.properties,r=[...Pi(t),...Ui(t)];for(let n of r)this.createProperty(n,t[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[r,n]of t)this.elementProperties.set(r,n)}this._$Eh=new Map;for(let[t,r]of this.elementProperties){let n=this._$Eu(t,r);n!==void 0&&this._$Eh.set(n,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let r=new Set(e.flat(1/0).reverse());for(let n of r)t.unshift(mn(n))}else e!==void 0&&t.push(mn(e));return t}static _$Eu(e,t){let r=t.attribute;return r===!1?void 0:typeof r=="string"?r:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let r of t.keys())this.hasOwnProperty(r)&&(e.set(r,this[r]),delete this[r]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return ji(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,r){this._$AK(e,r)}_$ET(e,t){let r=this.constructor.elementProperties.get(e),n=this.constructor._$Eu(e,r);if(n!==void 0&&r.reflect===!0){let o=(r.converter?.toAttribute===void 0?Tt:r.converter).toAttribute(t,r.type);this._$Em=e,o==null?this.removeAttribute(n):this.setAttribute(n,o),this._$Em=null}}_$AK(e,t){let r=this.constructor,n=r._$Eh.get(e);if(n!==void 0&&this._$Em!==n){let o=r.getPropertyOptions(n),s=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute===void 0?Tt:o.converter;this._$Em=n;let i=s.fromAttribute(t,o.type);this[n]=i??this._$Ej?.get(n)??i,this._$Em=null}}requestUpdate(e,t,r,n=!1,o){if(e!==void 0){let s=this.constructor;if(n===!1&&(o=this[e]),r??=s.getPropertyOptions(e),!((r.hasChanged??ar)(o,t)||r.useDefault&&r.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,r))))return;this.C(e,t,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:r,reflect:n,wrapped:o},s){r&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??t??this[e]),o!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||r||(t=void 0),this._$AL.set(e,t)),n===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[n,o]of this._$Ep)this[n]=o;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[n,o]of r){let{wrapped:s}=o,i=this[n];s!==!0||this._$AL.has(n)||i===void 0||this.C(n,void 0,o,i)}}let e=!1,t=this._$AL;try{(e=this.shouldUpdate(t))?(this.willUpdate(t),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(t)):this._$EM()}catch(r){throw e=!1,this._$EM(),r}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};Ge.elementStyles=[],Ge.shadowRootOptions={mode:"open"},Ge[dt("elementProperties")]=new Map,Ge[dt("finalized")]=new Map,Ni?.({ReactiveElement:Ge}),(jt.reactiveElementVersions??=[]).push("2.1.2");var lr=globalThis,wn=e=>e,_t=lr.trustedTypes,bn=_t?_t.createPolicy("lit-html",{createHTML:e=>e}):void 0,vn="$lit$",ze=`lit$${Math.random().toFixed(9).slice(2)}$`,kn="?"+ze,qi=`<${kn}>`,Le=document,ft=()=>Le.createComment(""),ht=e=>e===null||typeof e!="object"&&typeof e!="function",cr=Array.isArray,ur=`[ 	
\f\r]`,mt=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,$n=/-->/g,xn=/>/g,Ne=RegExp(`>|${ur}(?:([^\\s"'>=/]+)(${ur}*=${ur}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Sn=/'/g,An=/"/g,In=/^(?:script|style|textarea|title)$/i,Cn=e=>(t,...r)=>({_$litType$:e,strings:t,values:r}),P=Cn(1),Fi=Cn(2),qe=Symbol.for("lit-noChange"),L=Symbol.for("lit-nothing"),En=new WeakMap,Fe=Le.createTreeWalker(Le,129);function On(e,t){if(!cr(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return bn===void 0?t:bn.createHTML(t)}var Bi=(e,t)=>{let r=e.length-1,n=[],o,s=t===2?"<svg>":t===3?"<math>":"",i=mt;for(let a=0;a<r;a++){let l=e[a],p,c,u=-1,d=0;for(;d<l.length&&(i.lastIndex=d,(c=i.exec(l))!==null);)d=i.lastIndex,i===mt?c[1]==="!--"?i=$n:c[1]===void 0?c[2]===void 0?c[3]!==void 0&&(i=Ne):(In.test(c[2])&&(o=RegExp("</"+c[2],"g")),i=Ne):i=xn:i===Ne?c[0]===">"?(i=o??mt,u=-1):c[1]===void 0?u=-2:(u=i.lastIndex-c[2].length,p=c[1],i=c[3]===void 0?Ne:c[3]==='"'?An:Sn):i===An||i===Sn?i=Ne:i===$n||i===xn?i=mt:(i=Ne,o=void 0);let g=i===Ne&&e[a+1].startsWith("/>")?" ":"";s+=i===mt?l+qi:u>=0?(n.push(p),l.slice(0,u)+vn+l.slice(u)+ze+g):l+ze+(u===-2?a:g)}return[On(e,s+(e[r]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),n]},pr=class Ci{constructor({strings:t,_$litType$:r},n){let o;this.parts=[];let s=0,i=0,a=t.length-1,l=this.parts,[p,c]=Bi(t,r);if(this.el=Ci.createElement(p,n),Fe.currentNode=this.el.content,r===2||r===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(o=Fe.nextNode())!==null&&l.length<a;){if(o.nodeType===1){if(o.hasAttributes())for(let u of o.getAttributeNames())if(u.endsWith(vn)){let d=c[i++],g=o.getAttribute(u).split(ze),h=/([.?@])?(.*)/.exec(d);l.push({type:1,index:s,name:h[2],strings:g,ctor:h[1]==="."?Hi:h[1]==="?"?Wi:h[1]==="@"?Ki:zt}),o.removeAttribute(u)}else u.startsWith(ze)&&(l.push({type:6,index:s}),o.removeAttribute(u));if(In.test(o.tagName)){let u=o.textContent.split(ze),d=u.length-1;if(d>0){o.textContent=_t?_t.emptyScript:"";for(let g=0;g<d;g++)o.append(u[g],ft()),Fe.nextNode(),l.push({type:2,index:++s});o.append(u[d],ft())}}}else if(o.nodeType===8)if(o.data===kn)l.push({type:2,index:s});else{let u=-1;for(;(u=o.data.indexOf(ze,u+1))!==-1;)l.push({type:7,index:s}),u+=ze.length-1}s++}}static createElement(t,r){let n=Le.createElement("template");return n.innerHTML=t,n}};function Qe(e,t,r=e,n){if(t===qe)return t;let o=n===void 0?r._$Cl:r._$Co?.[n],s=ht(t)?void 0:t._$litDirective$;return o?.constructor!==s&&(o?._$AO?.(!1),s===void 0?o=void 0:(o=new s(e))._$AT(e,r,n),n===void 0?r._$Cl=o:(r._$Co??=[])[n]=o),o!==void 0&&(t=Qe(e,o._$AS(e,t.values),o,n)),t}var Di=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:r}=this._$AD,n=(e?.creationScope??Le).importNode(t,!0);Fe.currentNode=n;let o=Fe.nextNode(),s=0,i=0,a=r[0];for(;a!==void 0;){if(s===a.index){let l;a.type===2?l=new dr(o,o.nextSibling,this,e):a.type===1?l=new a.ctor(o,a.name,a.strings,this,e):a.type===6&&(l=new Vi(o,this,e)),this._$AV.push(l),a=r[++i]}s!==a?.index&&(o=Fe.nextNode(),s++)}return Fe.currentNode=Le,n}p(e){let t=0;for(let r of this._$AV)r!==void 0&&(r.strings===void 0?r._$AI(e[t]):(r._$AI(e,r,t),t+=r.strings.length-2)),t++}},dr=class Ei{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,r,n,o){this.type=2,this._$AH=L,this._$AN=void 0,this._$AA=t,this._$AB=r,this._$AM=n,this.options=o,this._$Cv=o?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,r=this._$AM;return r!==void 0&&t?.nodeType===11&&(t=r.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,r=this){t=Qe(this,t,r),ht(t)?t===L||t==null||t===""?(this._$AH!==L&&this._$AR(),this._$AH=L):t!==this._$AH&&t!==qe&&this._(t):t._$litType$===void 0?t.nodeType===void 0?(n=>cr(n)||typeof n?.[Symbol.iterator]=="function")(t)?this.k(t):this._(t):this.T(t):this.$(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==L&&ht(this._$AH)?this._$AA.nextSibling.data=t:this.T(Le.createTextNode(t)),this._$AH=t}$(t){let{values:r,_$litType$:n}=t,o=typeof n=="number"?this._$AC(t):(n.el===void 0&&(n.el=pr.createElement(On(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===o)this._$AH.p(r);else{let s=new Di(o,this),i=s.u(this.options);s.p(r),this.T(i),this._$AH=s}}_$AC(t){let r=En.get(t.strings);return r===void 0&&En.set(t.strings,r=new pr(t)),r}k(t){cr(this._$AH)||(this._$AH=[],this._$AR());let r=this._$AH,n,o=0;for(let s of t)o===r.length?r.push(n=new Ei(this.O(ft()),this.O(ft()),this,this.options)):n=r[o],n._$AI(s),o++;o<r.length&&(this._$AR(n&&n._$AB.nextSibling,o),r.length=o)}_$AR(t=this._$AA.nextSibling,r){for(this._$AP?.(!1,!0,r);t!==this._$AB;){let n=wn(t).nextSibling;wn(t).remove(),t=n}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},zt=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,r,n,o){this.type=1,this._$AH=L,this._$AN=void 0,this.element=e,this.name=t,this._$AM=n,this.options=o,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=L}_$AI(e,t=this,r,n){let o=this.strings,s=!1;if(o===void 0)e=Qe(this,e,t,0),(s=!ht(e)||e!==this._$AH&&e!==qe)&&(this._$AH=e);else{let i=e,a,l;for(e=o[0],a=0;a<o.length-1;a++)(l=Qe(this,i[r+a],t,a))===qe&&(l=this._$AH[a]),s||=!ht(l)||l!==this._$AH[a],l===L?e=L:e!==L&&(e+=(l??"")+o[a+1]),this._$AH[a]=l}s&&!n&&this.j(e)}j(e){e===L?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Hi=class extends zt{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===L?void 0:e}},Wi=class extends zt{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==L)}},Ki=class extends zt{constructor(e,t,r,n,o){super(e,t,r,n,o),this.type=5}_$AI(e,t=this){if((e=Qe(this,e,t,0)??L)===qe)return;let r=this._$AH,n=e===L&&r!==L||e.capture!==r.capture||e.once!==r.once||e.passive!==r.passive,o=e!==L&&(r===L||n);n&&this.element.removeEventListener(this.name,this,r),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Vi=class{constructor(e,t,r){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(e){Qe(this,e)}};(0,lr.litHtmlPolyfillSupport)?.(pr,dr),(lr.litHtmlVersions??=[]).push("3.3.3");var Ji=(e,t,r)=>{let n=r?.renderBefore??t,o=n._$litPart$;if(o===void 0){let s=r?.renderBefore??null;n._$litPart$=o=new dr(t.insertBefore(ft(),s),s,void 0,r??{})}return o._$AI(e),o},fr=globalThis,gt=class extends Ge{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ji(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return qe}};gt._$litElement$=!0,gt.finalized=!0,fr.litElementHydrateSupport?.({LitElement:gt}),(0,fr.litElementPolyfillSupport)?.({LitElement:gt}),(fr.litElementVersions??=[]).push("4.2.2");var Zi={attribute:!0,type:String,converter:Tt,reflect:!1,hasChanged:ar},Gi=(e=Zi,t,r)=>{let{kind:n,metadata:o}=r,s=globalThis.litPropertyMetadata.get(o);if(s===void 0&&globalThis.litPropertyMetadata.set(o,s=new Map),n==="setter"&&((e=Object.create(e)).wrapped=!0),s.set(r.name,e),n==="accessor"){let{name:i}=r;return{set(a){let l=t.get.call(this);t.set.call(this,a),this.requestUpdate(i,l,e,!0,a)},init(a){return a!==void 0&&this.C(i,void 0,e,a),a}}}if(n==="setter"){let{name:i}=r;return function(a){let l=this[i];t.call(this,a),this.requestUpdate(i,l,e,!0,a)}}throw Error("Unsupported decorator location: "+n)};function re(e){return(t,r)=>typeof r=="object"?Gi(e,t,r):((n,o,s)=>{let i=o.hasOwnProperty(s);return o.constructor.createProperty(s,n),i?Object.getOwnPropertyDescriptor(o,s):void 0})(e,t,r)}function se(e){return re({...e,state:!0,attribute:!1})}var Qi={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Yi=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,r){this._$Ct=e,this._$AM=t,this._$Ci=r}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}},hr=class extends Yi{constructor(e){if(super(e),this.it=L,e.type!==Qi.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===L||e==null)return this._t=void 0,this.it=e;if(e===qe)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};hr.directiveName="unsafeHTML",hr.resultType=1;var mr=class extends hr{};mr.directiveName="unsafeSVG",mr.resultType=2;var Xi=(e=>(...t)=>({_$litDirective$:e,values:t}))(mr),gr="amber",Rn={ember:{dark:`
      --primary: #f76b39;
      --primary-foreground: #000000;
    `,light:`
      --primary: #f76b39;
      --primary-foreground: #000000;
    `},carbon:{dark:`
      --primary: #fafafa;
      --primary-foreground: #18181b;
      --ring: #a1a1aa;
      --background: #121214;
      --foreground: #e4e4e7;
    `,light:`
      --primary: #18181b;
      --primary-foreground: #fafafa;
      --ring: #52525b;
      --background: #ffffff;
      --foreground: #18181b;
    `},cobalt:{dark:`
      --primary: #7aa2d6;
      --primary-foreground: #0f1a2a;
      --background: #1e2530;
      --foreground: #b4bcc8;
      --card: #181e27;
      --card-foreground: #ced5df;
      /* A touch lighter than the default #f05050, for 4.5:1 on this background */
      --destructive: #f25a5a;
    `,light:`
      --primary: #3a6cb0;
      --primary-foreground: #ffffff;
      --background: #ffffff;
      --foreground: #243244;
      --card: color-mix(in srgb, var(--background) 94%, var(--foreground));
      --card-foreground: color-mix(in srgb, var(--foreground) 90%, #000000);
      /* The light value again: the dark block's --destructive would otherwise apply here too */
      --destructive: #c81e1e;
    `},jade:{dark:`
      --primary: #00d390;
      --primary-foreground: #0b1f17;
      --background: #1d232a;
      --foreground: #a6adbb;
      --card: #181e25;
      --card-foreground: #c8cfd9;
    `,light:`
      --primary: #047857;
      --primary-foreground: #ffffff;
      --background: #ffffff;
      --foreground: #1a2e26;
      --card: color-mix(in srgb, var(--background) 94%, var(--foreground));
      --card-foreground: color-mix(in srgb, var(--foreground) 90%, #000000);
    `},indigo:{dark:`
      --primary: #818cf8;
      --primary-foreground: #1e1b4b;
      --background: #0f0e1c;
      --foreground: #e4e2f5;
    `,light:`
      --primary: #4f46e5;
      --primary-foreground: #ffffff;
      --background: #ffffff;
      --foreground: #1e1b3a;
    `},amber:{dark:`
      --primary: #f6a821;
      --primary-foreground: #000000;
      --background: #30333c;
      --foreground: #dfe2e7;
      --card: #383b43;
      /* The lightest dark surface: a lighter red keeps errors at 4.5:1 on it and its cards */
      --destructive: #f98080;
      --border: #3f424b;
      --sidebar: #2c2d35;
      --heading-color: #ffffff;
    `,light:`
      /* Dark enough for white text: 4.52:1 */
      --primary: #ab6534;
      --primary-foreground: #ffffff;
      --background: #ffffff;
      --foreground: #2a2d35;
      --card: color-mix(in srgb, var(--background) 94%, var(--foreground));
      --border: color-mix(in srgb, var(--background) 85%, var(--foreground));
      --sidebar: var(--background);
      --heading-color: var(--foreground);
      /* The light value again: the dark block's --destructive would otherwise apply here too */
      --destructive: #c81e1e;
    `}},jn=Object.keys(Rn),ea=4.5,ta=.12,Tn={dark:{background:"#1f1f23",foreground:"#d4d4d8",card:.08},light:{background:"#ffffff",foreground:"#27272a",card:.06}};function Pe(e){let t=/^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i.exec(String(e||"").trim());if(!t)return null;let r=t[1].length===3?[...t[1]].map(n=>n+n).join(""):t[1];return[0,2,4].map(n=>parseInt(r.slice(n,n+2),16))}var yr=e=>`#${e.map(t=>Math.round(t).toString(16).padStart(2,"0")).join("")}`,wr=(e,t,r)=>e.map((n,o)=>n+(t[o]-n)*r);function _n(e){let[t,r,n]=e.map(o=>{let s=o/255;return s<=.03928?s/12.92:((s+.055)/1.055)**2.4});return .2126*t+.7152*r+.0722*n}function ra(e,t){let[r,n]=[Pe(e),Pe(t)];if(!r||!n)return 1;let[o,s]=[_n(r),_n(n)].sort((i,a)=>a-i);return(o+.05)/(s+.05)}function br(e,t,r={}){let n=Pe(e);if(!n)return e;let o=Tn[t]||Tn.dark,s=Pe(r.background)||Pe(o.background),i=Pe(r.foreground)||Pe(o.foreground),a=[s,Pe(r.card)||wr(s,i,o.card),wr(s,n,ta)].map(yr),l=t==="light"?[0,0,0]:[255,255,255];for(let p=0;p<=50;p++){let c=yr(wr(n,l,p/50));if(a.every(u=>ra(c,u)>=ea))return c}return yr(l)}var Pt=(e,t)=>RegExp(`--${t}:\\s*([^;]+);`).exec(e)?.[1].trim();function zn(e,t){return`${e}  --primary-text-${t}: ${br(Pt(e,"primary"),t,{background:Pt(e,"background"),foreground:Pt(e,"foreground"),card:Pt(e,"card")})};
    `}function na(e,{dark:t,light:r}){let n=o=>{let s=o?`[color-scheme='${o}']`:"",i=[`:host([theme='${e}']${s})`];return e==="amber"&&i.push(`:host(:not([theme])${s})`),i.join(`,
  `)};return`
  /* --------- ${e.toUpperCase()}${e==="amber"?" (default)":""} --------- */
  ${n()} {${t}}
  ${n("light")} {${r}}
  @media (prefers-color-scheme: light) {
    ${n("system")} {${r}}
  }
`}function Pn(e){return!e||typeof e!="string"?!1:/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(e.trim())}function Un(e){if(!e||typeof e!="string")return{theme:gr};let t=e.trim(),r=t.toLowerCase();return jn.includes(r)?{theme:r}:Pn(t)?{theme:t}:{theme:gr}}function Mn(e,t){if(!e||!e.style)return;if(typeof t!="string"||jn.includes(t.trim().toLowerCase())||!Pn(t)){e.style.removeProperty("--primary"),e.style.removeProperty("--primary-foreground"),e.style.removeProperty("--primary-text-dark"),e.style.removeProperty("--primary-text-light");return}let r=t.trim();e.style.setProperty("--primary",r);let n=(function(o){if(!o||typeof o!="string")return!1;let s=o.trim().replace(/^#/,"");if(s.length===3&&(s=s.split("").map(i=>i+i).join("")),s.length===6||s.length===8){let i=parseInt(s.slice(0,2),16),a=parseInt(s.slice(2,4),16),l=parseInt(s.slice(4,6),16);return(i*299+a*587+l*114)/1e3>=128}return!1})(r)?"#000000":"#ffffff";e.style.setProperty("--primary-foreground",n),e.style.setProperty("--primary-text-dark",br(r,"dark")),e.style.setProperty("--primary-text-light",br(r,"light"))}var oa=Rt`:host{--font-sans:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;--font-mono:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Roboto Mono", monospace;--heading-font:var(--font-sans);--heading-weight:600;--heading-line-height:1.25;--heading-letter-spacing:normal;--heading-color:var(--foreground);--heading-margin-top:1.5em;--heading-margin-bottom:.5em;--h1-font-size:2rem;--h2-font-size:1.5rem;--h3-font-size:1.25rem;--h4-font-size:1rem;--h5-font-size:.875rem;--h6-font-size:.8125rem;--label-heading-font-size:var(--font-size-small);--line-height:1.6;--paragraph-spacing:1em;--radius:.25rem;--font-size-xs:11px;--font-size-small:12px;--font-size-description:13px;--font-size-mono:13px;--font-size-regular:14px;--resp-area-height:400px;--endpoint-body-left-border-width:5px;--table-schema-key-width:240px;--table-schema-key-text-overflow:ellipsis;--table-schema-key-whitespace:nowrap;--scroll-margin-top:120px;--param-label-width:12rem;--param-gap:.5rem;--param-row-gap:.25rem;--param-padding:.5rem;--auth-scheme-padding:.75rem;--value-list-gap:.375rem;--value-list-row-gap:.125rem;--value-list-label-gap:.25rem;--primary-text-dark:var(--primary);--primary-text-light:var(--primary);--ring:var(--primary);--focus-shadow:0 0 0 1px transparent, 0 0 0 2px color-mix(in srgb, var(--ring) 40%, transparent);--selection-bg:color-mix(in srgb, var(--primary) 25%, transparent);--selection-fg:var(--foreground);--sidebar-width:18.75rem;--sidebar-item-padding:.3125rem .625rem;--sidebar-logo-max-height:60px;--sidebar:var(--background);--sidebar-foreground:var(--foreground);--sidebar-label-foreground:color-mix(in srgb, var(--sidebar-foreground) 70%, var(--sidebar));--sidebar-primary:var(--primary-text);--sidebar-active-background:color-mix(in srgb, var(--sidebar-primary) 14%, transparent);--sidebar-accent-foreground:var(--foreground);--sidebar-border:var(--border);--sidebar-ring:var(--ring)}:host([radius=none]){--radius:0px}:host([radius=sm]),:host(:not([radius])){--radius:.25rem}:host([radius=md]){--radius:.375rem}:host([radius=lg]){--radius:.5rem}:host([radius=full]){--radius:9999px}:host([scale=sm]){--font-size-xs:11px;--font-size-small:11px;--font-size-description:12px;--font-size-mono:12px;--font-size-regular:13px;--sidebar-width:17rem}:host([scale=default]),:host(:not([scale])){--font-size-xs:11px;--font-size-small:12px;--font-size-description:13px;--font-size-mono:13px;--font-size-regular:14px;--sidebar-width:18.75rem}:host([scale=lg]){--font-size-xs:12px;--font-size-small:14px;--font-size-description:15px;--font-size-mono:15px;--font-size-regular:16px;--sidebar-width:21rem}:host,:host([color-scheme=dark]),:host([color-scheme=system]),:host(:not([color-scheme])){--background:#1f1f23;--foreground:#d4d4d8;--card:color-mix(in srgb, var(--background) 92%, var(--foreground));--card-foreground:color-mix(in srgb, var(--foreground) 90%, #fff);--muted:color-mix(in srgb, var(--background) 86%, var(--foreground));--muted-foreground:color-mix(in srgb, var(--foreground) 65%, var(--background));--primary-text:var(--primary-text-dark);--border:color-mix(in srgb, var(--background) 85%, var(--foreground));--sidebar-accent:color-mix(in srgb, var(--background) 88%, var(--foreground));--input:oklch(from var(--border) calc(l + .05) c h);--input-background:color-mix(in srgb, var(--background) 80%, #000);--method-get:#6ba2fa;--method-post:#68cc97;--method-put:#f59e0b;--method-delete:#f98080;--method-patch:#a78bfa;--method-head:#eab308;--method-options:#06b6d4;--method-trace:#f472b6;--method-query:#8f99f9;--method-default:#64748b;--method-badge-fg:#000;--destructive:#f05050;--blue:#3b82f6;--green:#68cc97;--orange:#f59e0b;--red:#f98080;--purple:#8b5cf6;--yellow:#eab308;--pink:#ec4899;--brown:#d97706;--syntax-comment:#8b949e;--syntax-keyword:#ff7b72;--syntax-operator:#c9d1d9;--syntax-string:#a5d6ff;--syntax-constant:#79c0ff;--syntax-function:#d2a8ff;--syntax-type:#d2a8ff;--syntax-variable:#ffa657;--syntax-property:#79c0ff;--syntax-tag:#7ee787;--syntax-selector:#d2a8ff;--syntax-inserted:#7ee787;--syntax-deleted:#ff7b72;--code-bg:var(--input-background)}:host([color-scheme=light]){--background:#fff;--foreground:#27272a;--card:color-mix(in srgb, var(--background) 94%, var(--foreground));--card-foreground:color-mix(in srgb, var(--foreground) 90%, #000);--muted:color-mix(in srgb, var(--background) 94%, var(--foreground));--muted-foreground:color-mix(in srgb, var(--foreground) 60%, var(--background));--primary-text:var(--primary-text-light);--border:color-mix(in srgb, var(--background) 85%, var(--foreground));--sidebar-accent:color-mix(in srgb, var(--background) 92%, var(--foreground));--input:color-mix(in srgb, var(--border) 75%, var(--foreground));--input-background:var(--background);--method-get:#336dec;--method-post:#048560;--method-put:#a16207;--method-delete:#dc2626;--method-patch:#7c3aed;--method-head:#854d0e;--method-options:#0e7490;--method-trace:#be185d;--method-query:#4f46e5;--method-default:#475569;--method-badge-fg:#fff;--destructive:#c81e1e;--blue:#2768f4;--green:#048560;--orange:#d97706;--red:#c81e1e;--purple:#7c3aed;--yellow:#b45309;--pink:#db2777;--brown:#92400e;--syntax-comment:#6e7781;--syntax-keyword:#cf222e;--syntax-operator:#24292f;--syntax-string:#0a3069;--syntax-constant:#0550ae;--syntax-function:#8250df;--syntax-type:#8250df;--syntax-variable:#953800;--syntax-property:#0550ae;--syntax-tag:#116329;--syntax-selector:#8250df;--syntax-inserted:#116329;--syntax-deleted:#cf222e;--code-bg:color-mix(in srgb, var(--background) 96%, var(--foreground))}@media (prefers-color-scheme:light){:host([color-scheme=system]){--background:#fff;--foreground:#27272a;--card:color-mix(in srgb, var(--background) 94%, var(--foreground));--card-foreground:color-mix(in srgb, var(--foreground) 90%, #000);--muted:color-mix(in srgb, var(--background) 94%, var(--foreground));--muted-foreground:color-mix(in srgb, var(--foreground) 60%, var(--background));--primary-text:var(--primary-text-light);--border:color-mix(in srgb, var(--background) 85%, var(--foreground));--sidebar-accent:color-mix(in srgb, var(--background) 92%, var(--foreground));--input:color-mix(in srgb, var(--border) 75%, var(--foreground));--input-background:var(--background);--method-get:#336dec;--method-post:#048560;--method-put:#a16207;--method-delete:#dc2626;--method-patch:#7c3aed;--method-head:#854d0e;--method-options:#0e7490;--method-trace:#be185d;--method-query:#4f46e5;--method-default:#475569;--method-badge-fg:#fff;--destructive:#c81e1e;--blue:#2768f4;--green:#048560;--orange:#d97706;--red:#c81e1e;--purple:#7c3aed;--yellow:#b45309;--pink:#db2777;--brown:#92400e;--syntax-comment:#6e7781;--syntax-keyword:#cf222e;--syntax-operator:#24292f;--syntax-string:#0a3069;--syntax-constant:#0550ae;--syntax-function:#8250df;--syntax-type:#8250df;--syntax-variable:#953800;--syntax-property:#0550ae;--syntax-tag:#116329;--syntax-selector:#8250df;--syntax-inserted:#116329;--syntax-deleted:#cf222e;--code-bg:color-mix(in srgb, var(--background) 96%, var(--foreground))}}${Ot(Object.entries(Rn).map(([e,{dark:t,light:r}])=>na(e,{dark:zn(t,"dark"),light:zn(r,"light")})).join(""))}`,sa=Rt`.rf-svg{--rf-step:color-mix(in srgb, var(--primary) 65%, var(--foreground));max-width:100%;height:auto;font-family:var(--font-sans);font-size:var(--font-size-description);display:block;overflow:visible}.rf-box{fill:var(--card);stroke:var(--border);stroke-width:1.25px}.rf-io>.rf-box{fill:var(--muted)}.rf-title{fill:var(--rf-step);font-weight:600;font-size:var(--font-size-regular)}.rf-sub{fill:var(--muted-foreground)}.rf-io-title,.rf-criteria{fill:var(--muted-foreground);font-size:var(--font-size-xs);text-transform:uppercase;letter-spacing:.04em}.rf-criteria{text-transform:none;letter-spacing:normal}.rf-path,.rf-method,.rf-unresolved{font-family:var(--font-mono);font-size:var(--font-size-small)}.rf-path{fill:var(--foreground)}.rf-method{fill:var(--method-default);font-weight:700}.rf-method-get{fill:var(--method-get)}.rf-method-post{fill:var(--method-post)}.rf-method-put{fill:var(--method-put)}.rf-method-delete{fill:var(--method-delete)}.rf-method-patch{fill:var(--method-patch)}.rf-method-head{fill:var(--method-head)}.rf-method-options{fill:var(--method-options)}.rf-method-trace{fill:var(--method-trace)}.rf-method-query{fill:var(--method-query)}.rf-unresolved{fill:var(--muted-foreground);font-style:italic}.rf-jump,.rf-clickable{cursor:pointer;outline:none}.rf-jump:hover .rf-step-name,.rf-jump:focus-visible .rf-step-name{text-decoration:underline}.rf-clickable:hover>.rf-box,.rf-clickable:focus-visible>.rf-box,.rf-step.rf-linked>.rf-box{stroke:var(--muted-foreground);stroke-width:2px}.rf-svg .rf-step.rf-selected>.rf-box,.rf-svg .rf-step.rf-running>.rf-box{stroke:var(--primary);stroke-width:2px}.rf-svg .rf-step.rf-passed:not(.rf-selected)>.rf-box{stroke:var(--green);stroke-width:2px}.rf-svg .rf-step.rf-failed:not(.rf-selected)>.rf-box{stroke:var(--destructive);stroke-width:2px}.rf-step.rf-skipped{opacity:.5}.rf-step.rf-running>.rf-box{stroke-dasharray:6 4;animation:1s linear infinite rf-march}@keyframes rf-march{to{stroke-dashoffset:-20px}}@media (prefers-reduced-motion:reduce){.rf-step.rf-running>.rf-box{animation:none}}.rf-seq{fill:none;stroke:var(--green);stroke-width:1.5px}.rf-head-seq{fill:var(--green)}.rf-sep{fill:none;stroke:var(--border);stroke-width:1px}.rf-row{font-size:var(--font-size-small)}.rf-in-name,.rf-out-name,.rf-bind-name,.rf-bind-val,.rf-act-when,.rf-act-then{fill:var(--foreground)}.rf-bind-name,.rf-bind-val,.rf-src-type,.rf-src-url,.rf-kw,.rf-in-type,.rf-in-default{font-family:var(--font-mono)}.rf-in-type,.rf-in-default,.rf-src-type,.rf-src-url,.rf-out-from,.rf-act-name,.rf-more,.rf-tag,.rf-sec-title{fill:var(--muted-foreground)}.rf-kw{font-weight:600}.rf-step-name,.rf-kw-step,.rf-from-arrow,.rf-row.rf-linked .rf-out-name{fill:var(--rf-step)}.rf-io .rf-sep{stroke:var(--muted-foreground);stroke-opacity:.35}.rf-out-from{font-family:var(--font-mono)}.rf-kw-input{fill:var(--blue)}.rf-kw-value,.rf-kw-expression{fill:var(--muted-foreground)}.rf-req{fill:var(--destructive);font-size:var(--font-size-xs);font-weight:600}.rf-more,.rf-tag,.rf-sec-title{font-size:var(--font-size-xs)}.rf-tag.rf-inherited{fill:color-mix(in srgb, var(--purple) 65%, var(--foreground));font-weight:600}.rf-tag.rf-external{font-weight:600}.rf-step-external>.rf-box{stroke-dasharray:5 3}.rf-sec-title{text-transform:uppercase;letter-spacing:.04em}.rf-check-type{fill:var(--muted-foreground)}.rf-check-type,.rf-check{font-family:var(--font-mono)}.rf-check{fill:var(--foreground)}.rf-success{--rf-kind:var(--green)}.rf-failure{--rf-kind:var(--destructive)}.rf-retry{--rf-kind:var(--orange)}.rf-goto{fill:none;stroke:var(--rf-kind);stroke-width:1.5px}.rf-goto.rf-retry{stroke-dasharray:5 4}.rf-head,.rf-act-arrow,.rf-line-start{fill:var(--rf-kind)}.rf-line-start{stroke:var(--card);stroke-width:1.5px}.rf-goto-label rect{fill:var(--background);stroke:var(--rf-kind);stroke-width:1px}.rf-goto-label text{fill:color-mix(in srgb, var(--rf-kind) 60%, var(--foreground));font-size:var(--font-size-xs);font-weight:600}.rf-end-pill{fill:var(--card);stroke:var(--rf-kind);stroke-width:1px}.rf-end{fill:color-mix(in srgb, var(--rf-kind) 60%, var(--foreground));font-size:var(--font-size-xs);letter-spacing:.04em;font-weight:700}.rf-end-pill.rf-default{stroke-dasharray:3 2}.rf-sec-note{fill:var(--muted-foreground);font-size:var(--font-size-xs);text-transform:none;letter-spacing:0}`,ia={passed:"\u2713",failed:"\u2715",retry:"\u21BB"},aa=7,Ut=20,la=(e,t=!1)=>e.length*aa+16+(t?14:0);function Ln(e,t=!1){return e==="done"?{state:"passed",text:"START"}:{state:e==="running"&&!t?"running":"idle",text:"START"}}function Mt(e,t,r,n={}){let o=n.spin??t==="running"?14:0,s=la(r,o>0),{at:i}=n,a=i?i.x-s/2:e.x+e.w-10-s,l=i?i.y-Ut/2:e.y+8,p=u=>Math.round(u*100)/100,c=r.replace(/[&<>]/g,u=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[u]);return`<g class="rf-anim-chip rf-chip-${t}${n.cls?` ${n.cls}`:""}"><rect class="rf-chip-box" x="${p(a)}" y="${p(l)}" width="${p(s)}" height="${Ut}" rx="${Ut/2}"/>`+(o?`<circle class="rf-chip-spin" cx="${p(a+13)}" cy="${p(l+Ut/2)}" r="4.5"/>`:"")+`<text x="${p(a+8+o)}" y="${p(l+14)}">${c}</text></g>`}var Be=26,ca=7.3,Nn=".rf-anim-chip{pointer-events:none}.rf-chip-box{fill:color-mix(in srgb,var(--rf-chip) 14%,var(--card));stroke:var(--rf-chip);stroke-opacity:.6}.rf-anim-chip text{fill:var(--rf-chip);font-size:11px;font-weight:700;font-family:var(--font-mono);letter-spacing:.02em}.rf-chip-idle{--rf-chip:var(--muted-foreground)}.rf-chip-running{--rf-chip:var(--primary)}.rf-chip-passed{--rf-chip:var(--green)}.rf-chip-failed{--rf-chip:var(--destructive)}.rf-chip-retry{--rf-chip:var(--orange)}.rf-chip-spin{fill:none;stroke:var(--rf-chip);stroke-width:2;stroke-dasharray:18 10;stroke-linecap:round;transform-box:fill-box;transform-origin:center;animation:rf-chip-spin .9s linear infinite}@keyframes rf-chip-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.rf-chip-spin{animation:none}}.rf-anim-end>.rf-chip-box{fill:color-mix(in srgb,var(--rf-chip) 22%,var(--card));stroke-opacity:1}",ua=Rt`.btn{border-radius:var(--radius);font-weight:600;font-size:var(--font-size-small);vertical-align:middle;text-align:center;white-space:nowrap;border:1px solid var(--primary);background:color-mix(in srgb, var(--primary) 12%, transparent);color:var(--primary);user-select:none;cursor:pointer;outline:0;justify-content:center;align-items:center;padding:.45em 1em;line-height:1.25;transition:background .2s,color .2s,border-color .2s,transform .1s;display:inline-flex;&:hover{background:color-mix(in srgb, var(--primary) 28%, transparent);color:var(--foreground)}&:disabled{background:var(--muted);color:var(--muted-foreground);border-color:var(--border);cursor:not-allowed;opacity:.4;box-shadow:none}&:active{filter:brightness(85%);transition:scale;transform:scale(.97)}&:focus-visible{box-shadow:var(--focus-shadow);outline:none}}.btn-primary,.btn.primary{background:var(--primary);border-color:var(--primary);color:var(--primary-foreground);&:hover{background:var(--primary);filter:brightness(110%);color:var(--primary-foreground)}}.btn-outline{border-width:1px;border-color:var(--input);background:color-mix(in srgb, var(--foreground) 5%, transparent);color:var(--foreground);box-shadow:none;&:hover{background:var(--muted);border-color:var(--muted-foreground);color:var(--foreground)}}.btn-link,.btn.link{color:var(--primary-text);box-shadow:none;text-decoration:underline;text-decoration-color:color-mix(in srgb, var(--primary-text) 40%, transparent);text-underline-offset:.2em;background:0 0;border-color:#0000;padding:0;text-decoration-thickness:1px}.btn-link:hover,.btn-link:focus-visible,.btn.link:hover,.btn.link:focus-visible{text-decoration-color:var(--primary-text);background:0 0}.btn-sm{font-size:var(--font-size-small);padding:.3em .75em}.btn.nav{border:1px solid var(--primary);&:hover{background:var(--primary)}}.badge{font-size:var(--font-size-xs);white-space:nowrap;background:var(--primary);color:var(--primary-foreground);user-select:none;border:1px solid #0000;border-radius:2px;justify-content:center;align-items:center;padding:4px;font-weight:500;line-height:1;display:inline-flex}.badge-tinted{background:color-mix(in srgb, currentColor 15%, transparent);border-color:currentColor}.badge-destructive{background:color-mix(in srgb, var(--destructive) 15%, transparent);color:var(--destructive);border-color:var(--destructive)}.input,input,textarea,select,pre{color:var(--foreground);background:var(--input-background);border:1px solid var(--input);border-radius:var(--radius);outline:none}textarea,pre{border-radius:min(var(--radius), .5rem)}pre{background:var(--code-bg)}button{font-family:var(--font-sans);color:var(--foreground)}.input,pre,select,textarea,input[type=file],input[type=text],input[type=password]{font-family:var(--font-mono);font-weight:400;font-size:var(--font-size-small);padding:6px 8px;transition:border-color .2s,box-shadow .2s}.input,select,input[type=text],input[type=password]{vertical-align:middle;padding:.45em .75em;line-height:1.25}.input:focus,.input:focus-visible,input[type=text]:focus,input[type=text]:focus-visible,input[type=password]:focus,input[type=password]:focus-visible,textarea:focus,textarea:focus-visible{border-color:var(--primary);box-shadow:var(--focus-shadow)}select{font-family:var(--font-sans);-webkit-appearance:none;-moz-appearance:none;appearance:none;cursor:pointer;background-image:url(data:image/svg+xml;charset=utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%3E%3Cpath%20d%3D%22M10.3%203.3L6%207.6%201.7%203.3A1%201%200%2000.3%204.7l5%205a1%201%200%20001.4%200l5-5a1%201%200%2010-1.4-1.4z%22%20fill%3D%22%23777777%22%2F%3E%3C%2Fsvg%3E);background-position:calc(100% - 5px);background-repeat:no-repeat;background-size:10px;padding-inline-end:2.25em}select:dir(rtl){background-position:5px}select:hover{border-color:var(--primary)}@supports (appearance:base-select){select,select::picker(select){appearance:base-select}select{background-image:none;justify-content:space-between;align-items:center;padding-inline-end:.75em;display:inline-flex}select:focus-visible{border-color:var(--primary);box-shadow:var(--focus-shadow);outline:none}select::picker(select){background:var(--input-background);color:var(--foreground);border:1px solid var(--input);border-radius:var(--radius);font-family:var(--font-sans);font-size:var(--font-size-small);scrollbar-width:thin;scrollbar-color:var(--input) var(--input-background);padding:4px;box-shadow:0 4px 16px #00000040}select option{border-radius:var(--radius);color:var(--foreground);cursor:pointer;font-family:var(--font-sans);font-size:var(--font-size-small);background:0 0;align-items:center;padding:4px 6px;transition:background .15s,color .15s;display:flex}select option:hover,select option:focus-visible{background:var(--primary);color:var(--primary-foreground)}select option:checked{background:color-mix(in srgb, var(--primary) 8%, transparent);color:var(--foreground);font-weight:500}select option:checked:hover,select option:checked:focus-visible{background:var(--primary);color:var(--primary-foreground)}select::picker-icon{content:"";background-color:var(--muted-foreground);transform-origin:50%;justify-content:center;align-items:center;width:12px;height:12px;margin-inline-start:8px;transition:transform .2s,background-color .15s;display:inline-flex;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") 50%/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") 50%/contain no-repeat}select:hover::picker-icon{background-color:var(--primary)}select:open::picker-icon{transform:rotate(180deg)}select option::checkmark{content:"➜";width:14px;height:14px;line-height:1;font-size:var(--font-size-xs);color:var(--primary);flex-shrink:0;justify-content:center;align-items:center;margin-inline-end:8px;display:inline-flex}select option:not(:checked)::checkmark{visibility:hidden}select option:hover::checkmark,select option:focus-visible::checkmark,select option:checked:hover::checkmark,select option:checked:focus-visible::checkmark{color:var(--primary-foreground)}}textarea::placeholder,input[type=text]::placeholder,input[type=password]::placeholder{color:var(--muted-foreground);opacity:1}input[type=file]{font-family:var(--font-sans);cursor:pointer;background:var(--input-background);border:1px solid var(--input);border-radius:var(--radius);padding:calc(.45em - 1px)}input[type=file]::file-selector-button,input[type=file]::-webkit-file-upload-button{font-family:var(--font-sans);font-size:var(--font-size-small);cursor:pointer;border:1px solid var(--primary);background:var(--primary);color:var(--primary-foreground);border-radius:var(--radius);-webkit-appearance:none;outline:none;padding:.3em .75em;line-height:1.25}input[type=file]::file-selector-button,input[type=file]::file-selector-button{font-family:var(--font-sans);font-size:var(--font-size-small);cursor:pointer;border:1px solid var(--primary);background:var(--primary);color:var(--primary-foreground);border-radius:var(--radius);-webkit-appearance:none;outline:none;padding:.3em .75em;line-height:1.25}pre,textarea{scrollbar-width:thin;scrollbar-color:var(--input) var(--input-background)}pre::-webkit-scrollbar,textarea::-webkit-scrollbar{width:8px;height:8px}pre::-webkit-scrollbar-track,textarea::-webkit-scrollbar-track{background:var(--input-background)}pre::-webkit-scrollbar-thumb,textarea::-webkit-scrollbar-thumb{background:var(--input);border-radius:2px}.link{font-size:var(--font-size-small);text-decoration:underline;text-decoration-color:color-mix(in srgb, var(--primary-text) 40%, transparent);text-underline-offset:.2em;color:var(--primary-text);font-family:var(--font-mono);margin-bottom:2px}input[type=checkbox]{appearance:none;box-sizing:border-box;width:3em;height:1.5em;font-size:var(--font-size-small);vertical-align:middle;background:var(--muted);border:1px solid var(--input);cursor:pointer;border-radius:999px;flex:none;margin:0;transition:background-color .2s,border-color .2s;position:relative;&:after{content:"";top:1px;background:var(--background);border-radius:50%;width:calc(1.5em - 4px);height:calc(1.5em - 4px);transition:transform .2s;position:absolute;inset-inline-start:1px;box-shadow:0 1px 2px #0000004d}&:checked{background:var(--green);border-color:var(--green)}&:checked:after{transform:translate(1.5em)}&:checked:dir(rtl):after{transform:translate(-1.5em)}&:focus-visible{box-shadow:var(--focus-shadow);outline:none}&:disabled{opacity:.5;cursor:not-allowed}@media (prefers-reduced-motion:reduce){&,&:after{transition:none}}}`,pa=class{constructor(e){this.host=e,this.active=!1,this.resolved="",this.observer=null,this.media=null,this.onPageChange=()=>this.apply(),e.addController(this)}hostConnected(){this.host.colorScheme==="auto"?this.enable():this.active&&(this.watch(!0),this.apply())}hostDisconnected(){this.watch(!1)}hostUpdate(){let e=this.host.colorScheme;e==="auto"?this.enable():this.active&&e!==this.resolved&&(this.active=!1,this.watch(!1))}enable(){this.active=!0,this.watch(!0),this.apply()}apply(){if(!this.active||typeof window>"u")return;let e=(function(t){let r=t.parentElement||t.getRootNode().host||document.documentElement,n=getComputedStyle(r).colorScheme||"",o=/\bdark\b/.test(n);return o===/\blight\b/.test(n)?window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark":o?"dark":"light"})(this.host);this.resolved=e,this.host.colorScheme!==e&&(this.host.colorScheme=e),this.host.getAttribute("color-scheme")!==e&&this.host.setAttribute("color-scheme",e)}watch(e){this.observer?.disconnect(),this.observer=null,this.media?.removeEventListener("change",this.onPageChange),this.media=null,e&&typeof window<"u"&&(this.observer=new MutationObserver(this.onPageChange),this.observer.observe(document.documentElement,{attributes:!0}),document.body&&this.observer.observe(document.body,{attributes:!0}),this.media=window.matchMedia("(prefers-color-scheme: light)"),this.media.addEventListener("change",this.onPageChange))}},da=["cycle","random","first"];function vr(e,t="cycle"){let r=Array.isArray(e)?e.join(","):String(e??"").trim(),n=r.match(/^(cycle|random|first)\s*:\s*(.*)$/i),o=da.includes(t)?t:"cycle";return{strategy:n?n[1].toLowerCase():o,codes:(n?n[2]:r).split(",").map(s=>s.trim()).filter(Boolean)}}function qn(e,t,r="cycle"){let{strategy:n,codes:o}=vr(e,r);return o.length?n==="random"?o[Math.floor(Math.random()*o.length)]:n==="first"?o[0]:o[Math.max(0,t)%o.length]:""}function Ae(e){return typeof e=="string"?e:e&&typeof e=="object"?JSON.stringify(e):String(e)}var fa=/%(3A|2F|3F|5B|5D|40|24|26|2B|2C|3B|3D)/gi;function ha(e){return encodeURIComponent(e).replace(fa,t=>decodeURIComponent(t))}function Lt(e){try{let t=new URL(String(e));return t.protocol==="http:"||t.protocol==="https:"?t.host.toLowerCase():""}catch{return""}}function Fn(e,t={}){let r=new Set,n=o=>{let s=Lt(o);s&&r.add(s)};for(let o of Object.values(e.sources||{}))n(o?.baseUrl);for(let o of Object.values(t))n(o);for(let o of Object.values(e.workflows||{}))for(let s of o?.steps||[]){let i=s?.operation?.url;i&&!String(i).includes("$")&&n(i)}return r}function Nt(e){let t=2166136261;for(let r of new TextEncoder().encode(String(e)))t^=r,t=Math.imul(t,16777619);return(t>>>0).toString(16).padStart(8,"0")}function Bn(e){return String(e??"").replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_|_$/g,"").toUpperCase()}function ma(e){let t=String(e??"");return`MCP_AUTH_${Bn(t)||`SCHEME_${Nt(t).toUpperCase()}`}`}var Dn=e=>e?.type==="http"&&String(e.scheme).toLowerCase()==="basic";function kr(e){let t={};for(let r of Object.values(e?.sources||{}))for(let[n,o]of Object.entries(r?.securitySchemes||{})){let s=ma(n);t[n]=Dn(o)?[`${s}_USERNAME`,`${s}_PASSWORD`]:[s]}return t}function qt(e){let t=Object.keys(e?.sources||{});return t.length===1?{[t[0]]:"MCP_BASE_URL"}:Object.fromEntries(t.map(r=>[r,`MCP_BASE_URL_${Bn(r)||`SOURCE_${Nt(r).toUpperCase()}`}`]))}function $r(e,t,r){for(let n of Object.keys(e))n.toLowerCase()===t.toLowerCase()&&delete e[n];e[t]=r}function Hn(e,t,r){let n=typeof t=="string"?t:t?.token||t?.accessToken;if(e.type==="apiKey"){let o=Ae(t);if(e.in==="query")r.query.set(e.name,o);else if(e.in==="cookie"){let s=`${e.name}=`,i=r.cookies.filter(a=>!a.startsWith(s));r.cookies.splice(0,r.cookies.length,...i,s+encodeURIComponent(o))}else $r(r.headers,e.name||"Authorization",o)}else if(Dn(e)){let o=typeof t=="string"?t:`${t?.username??""}:${t?.password??""}`;$r(r.headers,"Authorization",`Basic ${(function(s){let i=new TextEncoder().encode(s),a="";for(let l of i)a+=String.fromCharCode(l);return btoa(a)})(o)}`)}else n&&$r(r.headers,"Authorization",`Bearer ${Ae(n)}`)}function ga(e,t,r={},n={}){let o=e.sources?.[t.source]||{},s=t.url?"":(function(m){let f=String(m||"");if(!f)return"";if(Lt(f))return f;let b=globalThis.location?.href;if(!Lt(b))return"";try{return new URL(f,b).href}catch{return""}})(n.baseUrls?.[t.source]||o.baseUrl).replace(/\/$/,"");if(!t.url&&!s)throw Error((function(m,f){return`No base URL for the API "${f}": its OpenAPI document names no absolute server URL. Set ${qt(m)[f]||"MCP_BASE_URL"} (rapidoc mcp serve with one API also takes --base-url), or pass baseUrls to the runtime`})(e,t.source));let i={},a=new URLSearchParams,l=[],p=[],c=t.url?(function(m,f,b){let $=String(b.url??f.url),x=Lt($);if(!x)throw Error(`x-operation URL "${$}" is not an absolute http or https URL`);if(!String(f.url).includes("$"))return $;let S=(b.externalHosts||[]).map(R=>String(R).toLowerCase());if(S.includes("*")||S.includes(x)||S.includes(new URL($).hostname)||(b.knownHosts||Fn(m,b.baseUrls)).has(x))return $;throw Error(`x-operation URL host ${x} is not allowed: a URL computed at run time may only go to a host the workflow names, unless the runtime's externalHosts lists it`)})(e,t,n):t.path||"",u;for(let m of t.params||[]){let f=r[m.arg||m.name];if(f!=null)if(m.in==="path"){let b=Ae(f);if(b==="."||b==="..")throw Error(`Path parameter ${m.name} can't be "${b}"`);c=c.split(`{${m.name}}`).join(encodeURIComponent(b))}else if(m.in==="query")for(let b of Array.isArray(f)?f:[f])m.allowReserved?l.push(`${encodeURIComponent(m.name)}=${ha(Ae(b))}`):a.append(m.name,Ae(b));else m.in==="header"?i[m.name]=Ae(f):m.in==="cookie"?p.push(`${m.name}=${encodeURIComponent(Ae(f))}`):m.in==="body"&&(u={contentType:m.contentType||"application/json",value:f})}let d=c.match(/\{[^}]+\}/g);if(d){let m=Error(`Missing path parameter ${d.join(", ")}`);throw m.missingPathParams=d.map(f=>f.slice(1,-1)),m}let g={headers:i,query:a,cookies:p};(function(m,f,b,$){if(!Array.isArray(m)||!m.length)return;let x=m.find(S=>Object.keys(S).every(R=>b[R]!==void 0));if(!x){if(m.some(S=>!Object.keys(S).length))return;x=m[0]}for(let S of Object.keys(x)){let R=f?.[S],k=b[S];R&&k!==void 0&&Hn(R,k,$)}})(t.security,o.securitySchemes,n.credentials||{},g),(function(m,f){let b=$=>$!=null&&$!=="";for(let{scheme:$,values:x={}}of m||[]){if(!$)continue;let S;$.type==="apiKey"?S=x.apiKey:$.type==="http"&&String($.scheme).toLowerCase()==="basic"?(b(x.username)||b(x.password))&&(S={username:Ae(x.username??""),password:Ae(x.password??"")}):S=b(x.token)?x.token:x.accessToken,b(S)&&Hn($,S,f)}})(n.security,g);let h={url:s+c,method:t.method||"GET",headers:i},y=[a.toString(),...l].filter(Boolean).join("&");if(y&&(h.url+=(h.url.includes("?")?"&":"?")+y),p.length&&(i.Cookie=p.join("; ")),Object.keys(i).some(m=>m.toLowerCase()==="accept")||(i.Accept="application/json"),u)if(u.contentType==="application/x-www-form-urlencoded"){let m=new URLSearchParams;for(let[f,b]of Object.entries(u.value||{}))m.append(f,Ae(b));h.body=m.toString(),i["Content-Type"]=u.contentType}else h.body=typeof u.value=="string"?u.value:JSON.stringify(u.value),i["Content-Type"]=u.contentType.startsWith("multipart/")?"application/json":u.contentType;return h}var Wn={ECONNREFUSED:"connection refused",ENOTFOUND:"host not found",EAI_AGAIN:"host not found",ECONNRESET:"the connection was reset",ETIMEDOUT:"the connection timed out",EHOSTUNREACH:"host unreachable",ENETUNREACH:"network unreachable"};function ya(e,t){if(e?.name==="TimeoutError")return"no response within the time allowed";if(e?.name==="AbortError")return"the request was stopped";let r=e?.cause?.code||e?.code,n=typeof r=="string"?r:"",o="";try{o=new URL(t).host}catch{}let s=o?`could not reach ${o}`:"could not send the request";return n&&Wn[n]?`${s}: ${Wn[n]}`:n&&/CERT|SELF_SIGNED|UNABLE_TO_VERIFY|TLS|SSL/i.test(n)?`${s}: its TLS certificate was not accepted (${n})`:n?`${s}: ${n}`:e?.cause?.message?`${s}: ${e.cause.message}`:e?.name==="TypeError"&&/fetch|network|load failed/i.test(e.message||"")?"document"in globalThis?`${s}: the server did not answer, or does not allow requests from this page (CORS)`:s:e?.message||String(e)}function De(e){return{isError:!0,content:[{type:"text",text:e}]}}function wa(e,t={}){if(e?.manifestVersion!==1)throw Error(`This MCP runtime reads manifest version 1, and the manifest is ${e?.manifestVersion===void 0?"not versioned (no manifestVersion)":`version ${JSON.stringify(e.manifestVersion)}`}. Build the manifest again, or use the runtime of the RapiDoc version that wrote it.`);let r=t.fetch||globalThis.fetch,n={credentials:t.credentials||{},baseUrls:t.baseUrls||{},externalHosts:t.externalHosts||[],knownHosts:Fn(e,t.baseUrls)},o=new Map((e.tools||[]).map(l=>[l.name,l])),s=new Map((e.resources||[]).map(l=>[l.uri,l]));async function i(l,p,c={}){let u,d,g;try{u=ga(e,l,p,{...n,...c.credentials&&{credentials:{...n.credentials,...c.credentials}},security:c.security,url:c.url}),c.headers&&(u.headers={...u.headers,...c.headers})}catch(y){return{error:De(y.message),...y.missingPathParams&&{missingPathParams:y.missingPathParams}}}if(c.beforeSend&&await c.beforeSend(u)===!1)return{request:u,error:De("The request was not sent")};try{d=await r(u.url,{method:u.method,headers:u.headers,body:u.body}),g=await d.text()}catch(y){return{request:u,error:De(ya(y,u.url))}}let h={};return typeof d.headers?.forEach=="function"&&d.headers.forEach((y,m)=>h[m]=y),{request:u,response:d,headers:h,text:g,data:(function(y){try{return JSON.parse(y)}catch{}})(g)}}let a={manifest:e,execute:i,listTools(){return[...o.values()].map(({name:l,description:p,inputSchema:c,annotations:u})=>({name:l,description:p,inputSchema:c,annotations:u}))},listResources(){return[...s.values()].map(({name:l,uri:p,description:c,mimeType:u})=>({name:l,uri:p,description:c,mimeType:u}))},async callTool(l,p={},c={}){let u=o.get(l);if(!u)return De(`Unknown tool "${l}"`);if(u.workflow)return t.runWorkflow?t.runWorkflow(a,u,p,c):De(`Tool "${l}" is a workflow; this runtime was created without workflow support`);if(!u.operation)return De(`Tool "${l}" has nothing to run`);let{error:d,response:g,text:h,data:y}=await i(u.operation,p||{});if(d)return d;let m=y===void 0?h:JSON.stringify(y,null,2);if(!g.ok)return De(`HTTP ${g.status}${g.statusText?` ${g.statusText}`:""}
${m}`);let f={content:[{type:"text",text:m}]};return y&&typeof y=="object"&&!Array.isArray(y)&&(f.structuredContent=y),f},async readResource(l){let p=s.get(l);if(!p)throw Error(`Unknown resource "${l}"`);let{error:c,response:u,text:d}=await i(p.operation,{});if(c)throw Error(c.content[0].text);if(!u.ok)throw Error(`HTTP ${u.status} reading ${l}: ${d}`);return{contents:[{uri:l,mimeType:p.mimeType||"application/json",text:d}]}}};return a}function Ft(e){return typeof e=="string"?e:e&&typeof e=="object"?JSON.stringify(e):String(e)}function Ye(e,t){let r={isError:!0,content:[{type:"text",text:e}]};return t&&Object.defineProperty(r,"failure",{value:t,enumerable:!1}),r}function ba(e,t){if(!t)return e;let r=e;for(let n of t.split("/").slice(1)){let o=n.replace(/~1/g,"/").replace(/~0/g,"~");if(typeof r!="object"||!r)return;r=r[o]}return r}function Xe(e,t){let r=e;for(let n of t){if(typeof r!="object"||!r)return;r=r[n]}return r}function yt(e,t){let r=String(e).match(/^\$([A-Za-z]+)((?:\.[^.#\s]+)*)(?:#(.*))?$/);if(!r)return;let[,n,o,s]=r,i=o?o.slice(1).split("."):[];switch(n){case"inputs":return Xe(t.inputs||{},i);case"steps":return Xe(t.steps||{},i);case"workflows":return Xe(t.workflows||{},i);case"outputs":return Xe(t.outputs||{},i);case"statusCode":return t.response?.status;case"url":return t.request?.url;case"method":return t.request?.method;case"response":case"request":{let a=t[n];if(!a)return;let[l,...p]=i;if(l==="body")return Xe(ba(a.body,s||""),p);if(l==="header"||l==="headers"){let c=p.join(".").toLowerCase(),u=a.headers||{},d=Object.keys(u).find(g=>g.toLowerCase()===c);return d===void 0?void 0:u[d]}return l==="query"||l==="path"?Xe(a[l]||{},p):void 0}}}var va=/^\$[A-Za-z][^\s{}]*$/;function Ce(e,t){if(typeof e=="string")return va.test(e)?yt(e,t):e.replace(/\{(\$[^{}]+)\}/g,(r,n)=>{let o=yt(n,t);return o==null?"":Ft(o)});if(Array.isArray(e))return e.map(r=>Ce(r,t));if(e&&typeof e=="object"){let r={};for(let[n,o]of Object.entries(e))r[n]=Ce(o,t);return r}return e}function Kn(e){let t=[],r=/\s*(?:(&&|\|\||==|!=|<=|>=|<|>|!|\(|\))|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)|(\$[^\s()&|=!<>]+)|(true|false|null))/y,n=0;for(;;){r.lastIndex=n;let o=r.exec(e);if(!o)break;n=r.lastIndex,o[1]?t.push({op:o[1]}):o[2]?t.push({value:o[2].slice(1,-1).replace(/\\(.)/g,"$1")}):o[3]?t.push({value:Number(o[3])}):o[4]?t.push({expr:o[4]}):o[5]&&t.push({value:o[5]==="true"||o[5]!=="false"&&null})}if(e.slice(n).trim())throw Error(`Cannot parse condition "${e}"`);return t}function Vn(e,t){if(e===t)return!0;let r=n=>n==null;return r(e)||r(t)?r(e)&&r(t):typeof e=="object"||typeof t=="object"?JSON.stringify(e)===JSON.stringify(t):String(e)===String(t)}function Jn(e,t){let r=Kn(e),n=0,o=()=>r[n],s=(...u)=>o()?.op&&u.includes(o().op)?r[n++].op:null,i=()=>{if(s("!"))return!i();if(s("(")){let d=p();if(!s(")"))throw Error(`Missing ) in "${e}"`);return d}let u=r[n++];if(!u||u.op)throw Error(`Unexpected ${u?u.op:"end"} in "${e}"`);return u.expr===void 0?u.value:yt(u.expr,t)},a=()=>{let u=i(),d=s("==","!=","<=",">=","<",">");if(!d)return u;let g=i();if(d==="==")return Vn(u,g);if(d==="!=")return!Vn(u,g);let[h,y]=[Number(u),Number(g)];return d==="<"?h<y:d===">"?h>y:d==="<="?h<=y:h>=y},l=()=>{let u=a();for(;s("&&");)u=a()&&u;return u},p=()=>{let u=l();for(;s("||");)u=l()||u;return u},c=p();if(n<r.length)throw Error(`Unexpected ${r[n].op??"token"} in "${e}"`);return!!c}var wt=Symbol("nothing");function xr(e){return Array.isArray(e)?e:e&&typeof e=="object"?Object.values(e):[]}function Zn(e,t){if(e===t)return!0;if(typeof e!="object"||typeof t!="object"||e===null||t===null||Array.isArray(e)!==Array.isArray(t))return!1;let r=Object.keys(e),n=Object.keys(t);return r.length===n.length&&r.every(o=>o in t&&Zn(e[o],t[o]))}function Bt(e,t){return typeof e=="number"&&typeof t=="number"||typeof e=="string"&&typeof t=="string"?e<t:!1}function Gn(e,t,r){if(typeof e!="string"||typeof t!="string")return!1;try{return new RegExp(r?`^(?:${t})$`:t,"u").test(e)}catch{return!1}}var Qn={length:[e=>typeof e=="string"?[...e].length:Array.isArray(e)?e.length:e&&typeof e=="object"?Object.keys(e).length:wt,["value"]],count:[e=>e.length,["nodes"]],value:[e=>e.length===1?e[0]:wt,["nodes"]],match:[(e,t)=>Gn(e,t,!0),["value","value"]],search:[(e,t)=>Gn(e,t,!1),["value","value"]]},Yn=new Map;function Xn(e,t){let r=Yn.get(e);return r||(r=(function(n){let o=0,s=w=>{throw Error(`Cannot parse JSONPath "${n}": ${w} at ${o}`)},i=()=>{for(;/\s/.test(n[o]||"");)o++},a=w=>n.startsWith(w,o)?(o+=w.length,!0):!1,l=w=>a(w)||s(`expected ${w}`),p=w=>{w.lastIndex=o;let O=w.exec(n);return O&&(o=w.lastIndex),O?.[0]},c=()=>p(/[A-Za-z_\u0080-￿][\w\u0080-￿]*/y)??s("expected a member name"),u=()=>{let w=n[o++],O="";for(;o<n.length&&n[o]!==w;){if(n[o]!=="\\"){O+=n[o++];continue}let A=n[o+1];o+=2,A==="u"?(O+=String.fromCharCode(parseInt(n.slice(o,o+4),16)),o+=4):O+={b:"\b",f:"\f",n:`
`,r:"\r",t:"	"}[A]??A}return l(w),O},d=()=>{let w=p(/-?\d+/y);return w===void 0?void 0:Number(w)},g=w=>(O,A)=>{O&&typeof O=="object"&&!Array.isArray(O)&&Object.hasOwn(O,w)&&A.push(O[w])},h=(w,O)=>O.push(...xr(w)),y=w=>(O,A)=>{if(!Array.isArray(O))return;let C=w<0?O.length+w:w;C>=0&&C<O.length&&A.push(O[C])},m=(w,O,A)=>(C,j)=>{if(!Array.isArray(C)||A===0)return;let U=C.length,_=N=>N<0?U+N:N;if(A>0){let N=Math.min(Math.max(_(w??0),0),U),I=Math.min(Math.max(_(O??U),0),U);for(let v=N;v<I;v+=A)j.push(C[v])}else{let N=Math.min(Math.max(_(w??U-1),-1),U-1),I=Math.min(Math.max(_(O??-U-1),-1),U-1);for(let v=N;v>I;v+=A)j.push(C[v])}},f=()=>{l("[");let w=[];do{i();let O=n[o];if(O==="'"||O==='"')w.push(g(u()));else if(a("*"))w.push(h);else if(a("?")){let A=E();w.push((C,j,U)=>{for(let _ of xr(C))A(_,U)&&j.push(_)})}else{let A=d();if(i(),n[o]!==":")A===void 0&&s("expected a selector"),w.push(y(A));else{o++,i();let C=d();i();let j=1;a(":")&&(i(),j=d()??1),w.push(m(A,C,j))}}i()}while(a(","));return l("]"),w},b=()=>{let w=[];for(;;){let O=o;if(i(),a("..")){let A=n[o]==="["?f():a("*")?[h]:[g(c())];w.push({descendants:!0,selectors:A})}else if(n[o]==="[")w.push({selectors:f()});else if(a("."))w.push({selectors:[a("*")?h:g(c())]});else return o=O,w}},$=(w,O,A)=>{for(let C of w){let j=[],U=_=>{for(let N of C.selectors)N(_,j,A);if(C.descendants)for(let N of xr(_))U(N)};for(let _ of O)U(_);O=j}return O},x=()=>{i();let w=n[o];if(w==="@"||w==="$"){o++;let _=b();return{kind:"nodes",get:(N,I)=>$(_,[w==="@"?N:I],I)}}if(w==="'"||w==='"'){let _=u();return{kind:"value",get:()=>_}}let O=p(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?|true\b|false\b|null\b/y);if(O!==void 0){let _=JSON.parse(O);return{kind:"value",get:()=>_}}let A=p(/[a-z][a-z0-9_]*(?=\()/y);A&&Qn[A]||s(A?`unknown function ${A}()`:"expected a value");let[C,j]=Qn[A];l("(");let U=[];do U.push(x());while(i(),a(","));return l(")"),U.length!==j.length&&s(`${A}() takes ${j.length} arguments`),{kind:A==="match"||A==="search"?"logical":"value",get:(_,N)=>C(...U.map((I,v)=>j[v]==="nodes"?I.get(_,N):S(I,_,N)))}},S=(w,O,A)=>{let C=w.get(O,A);return w.kind==="nodes"?C.length===1?C[0]:wt:C},R=()=>{if(i(),a("!")){let C=R();return(j,U)=>!C(j,U)}if(a("(")){let C=E();return i(),l(")"),C}let w=x();i();let O=["==","!=","<=",">=","<",">"].find(C=>n.startsWith(C,o));if(!O){if(w.kind==="nodes")return(C,j)=>w.get(C,j).length>0;if(w.kind==="logical")return(C,j)=>w.get(C,j)===!0;s("expected a comparison")}o+=O.length;let A=x();return(C,j)=>(function(U,_,N){let I=U===wt||N===wt?U===N:Zn(U,N);return _==="=="?I:_==="!="?!I:_==="<"?Bt(U,N):_===">"?Bt(N,U):_==="<="?I||Bt(U,N):I||Bt(N,U)})(S(w,C,j),O,S(A,C,j))},k=(w,O,A)=>()=>{let C=w();for(;;){if(i(),!a(O))return C;let[j,U]=[C,w()];C=(_,N)=>A(j(_,N),()=>U(_,N))}},E=k(k(R,"&&",(w,O)=>w&&O()),"||",(w,O)=>w||O());i(),l("$");let T=b();return i(),o<n.length&&s("unexpected text"),w=>$(T,[w],w)})(e),Yn.set(e,r)),r(t)}var ka=["==","!=","<=",">=","<",">"];function $a(e){if(e===void 0)return"nothing";let t=typeof e=="string"?`'${e}'`:JSON.stringify(e);return t.length>80?`${t.slice(0,79)}\u2026`:t}function xa(e,t){let r=t.response?`HTTP ${t.response.status}`:"",n;if((e.type||"simple")!=="simple")return r;try{n=Kn(e.condition)}catch{return r}if(n.length!==3||!ka.includes(n[1].op))return r;let o=[n[0],n[2]].filter(s=>s.expr!==void 0);if(o.length!==1||o[0].expr==="$statusCode")return r;try{return $a(yt(o[0].expr,t))}catch{return r}}function Sa(e,t,r){return e.map(n=>{let o=(t.parameters||[]).find(l=>l.name===n&&l.in!=="query"),s=`path parameter ${n} has no value`;if(!o)return`${s}: the step does not set it`;if(typeof o.value!="string"||!o.value.startsWith("$"))return s;let i=/^\$inputs\.([^.#\s]+)$/.exec(o.value);if(i&&r.inputs?.[i[1]]===void 0)return`${s}: the step sets it from ${o.value}, which was not given`;let a=/^\$steps\.([^.]+)\.outputs\./.exec(o.value);return a?`${s}: the step sets it from ${o.value}, which step ${a[1]} did not give`:`${s}: the step sets it from ${o.value}, which has no value`}).join("; ")}var eo=new WeakMap;function Aa(e,t){let r=eo.get(e);if(!r){let n=JSON.stringify([e.parameters,e.requestBody,e.operation?.url,e.security]);r=[...new Set([...n.matchAll(/\$workflows\.([A-Za-z0-9_-]+)/g)].map(o=>o[1]))],eo.set(e,r)}return r.filter(n=>!t[n])}function Sr(e,t){return t?`expected ${e}, got ${t}`:e}function to(e,t){let r=e.type||"simple";if(r==="simple")return Jn(e.condition,t);let n=yt(e.context,t);return r==="regex"?n!=null&&new RegExp(e.condition).test(Ft(n)):n===void 0?!1:Xn(e.condition,n).length?!0:/^\s*\$\s*\[\s*\?/.test(e.condition)&&typeof n=="object"&&!!n&&!Array.isArray(n)&&Xn(e.condition,[n]).length>0}function Ia(e,t,r){let n=String(t).split("/").slice(1).map(i=>i.replace(/~1/g,"/").replace(/~0/g,"~"));if(!n.length)return r;let o=Array.isArray(e)?[...e]:{...e},s=o;for(let[i,a]of n.entries()){if(i===n.length-1){s[a]=r;break}let l=s[a];s[a]=Array.isArray(l)?[...l]:{...l},s=s[a]}return o}var Ca=1e3;function Ee(e){if(e===void 0)return e;try{return structuredClone(e)}catch{return JSON.parse(JSON.stringify(e))}}function bt(e,t){return`${e} failed: ${t?.message??String(t)}`}function Ea(e,t){return(e||[]).every(r=>{try{return to(r,t)}catch{return!1}})}var ro=16;function Oa(e){return e==null||e===!1?null:typeof e=="string"?e:typeof e=="object"?e.apiKey===void 0?e.username!==void 0||e.password!==void 0?{username:e.username??"",password:e.password??""}:e.token===void 0?e.accessToken===void 0?null:String(e.accessToken):String(e.token):String(e.apiKey):null}function Ra(e){let t=(e.security||[]).find(r=>r&&Object.keys(r).length);return t?Object.keys(t):[]}async function no(e,t,r,n={}){let o=e.manifest.workflows?.[t.workflow];if(!o)return Ye(`Workflow "${t.workflow}" is not in the manifest`,{kind:"not-found"});let s=n.depth||0;if(s>ro)return Ye(`Workflow ${o.workflowId} is called ${ro} workflows deep: a workflow that calls itself?`,{kind:"depth"});let i=n.sleep||(k=>new Promise(E=>setTimeout(E,k))),a=n.maxStepRuns||Ca,{signal:l}=n,p=l&&new Promise(k=>l.addEventListener("abort",k,{once:!0})),c=n.workflows||{},u=n.authCache||new Map,d={};for(let[k,E]of Object.entries(o.inputs?.properties||{}))E&&E.default!==void 0&&(d[k]=E.default);for(let[k,E]of Object.entries(r||{}))E!==void 0&&(d[k]=E);let g=(o.inputs?.required||[]).filter(k=>d[k]===void 0);if(g.length)return Ye(`missing input${g.length>1?"s":""} ${g.join(", ")}`,{kind:"missing-inputs",missingInputs:g});let h=o.steps,y=k=>h.findIndex(E=>E.stepId===k),m={},f=new Map,b=0,$=0,x=null,S=async(k,E,T)=>{let w={};for(let O of T||Ra(k)){if(E==="start"&&u.has(O)){let j=u.get(O);j!==null&&(w[O]=j);continue}let A=e.manifest.sources?.[k.source]?.securitySchemes?.[O],C=Oa(await n.authenticate({schemeId:O,scheme:Ee(A),source:k.source,workflowId:o.workflowId,reason:E}));u.set(O,C),C!==null&&(w[O]=C)}return w};for(;b>=0&&b<h.length;){if(l?.aborted)return Ye(`Workflow ${o.workflowId} was stopped before step ${h[b].stepId}`,{kind:"stopped",stepId:h[b].stepId,halted:!0});if(++$>a){let K=x?`: it kept going back from ${x.from} to ${x.to}${x.name?` (${x.name})`:""}`:"";return Ye(`Workflow ${o.workflowId} stopped after ${a} steps${K}`,{kind:"step-limit",halted:!0})}let k=h[b],E=K=>{let Z=y(K.stepId);return Z<=b&&(x={from:k.stepId,to:K.stepId,name:K.name}),Z},T=(f.get(k.stepId)||0)+1;f.set(k.stepId,T);let w={inputs:d,steps:m,workflows:c},O={};for(let K of k.parameters||[])O[K.name]=Ce(K.value,w);if(k.requestBody){let K=Ce(k.requestBody.payload,w);for(let Z of k.requestBody.replacements||[])K=Ia(K,Z.target,Ce(Z.value,w));O.body=K}let A={workflowId:o.workflowId,stepId:k.stepId,attempt:T,...n.calledFrom&&{calledFrom:n.calledFrom}};n.onStepStart?.(A);let C="",j="",U="",_="",N,I=[],v=Aa(k,c);if(v.length)C=`workflow ${v.join(", ")} has not run, and this step reads $workflows.${v[0]}: run it first`,j=C,_="reference",N={...w};else if(k.workflow){let K=await no(e,{workflow:k.workflow},O,{...n,workflows:c,authCache:u,depth:s+1,calledFrom:{workflowId:o.workflowId,stepId:k.stepId}});if(N={...w,outputs:K.isError?void 0:K.structuredContent},K.isError){let Z=K.failure||{};j=Z.kind==="step"?`called workflow ${k.workflow} failed at step ${Z.stepId}: ${Z.reason}`:`called workflow ${k.workflow} could not run: ${K.content[0].text.split(`
`)[0]}`,_="workflow",Z.halted&&(C=j)}}else{let K=n.requestHeaders?.({...A,operation:k.operation}),Z=K?{headers:K}:{};if(k.operation.url){let le=Ce(k.operation.url,w);Z.url=le==null?"":Ft(le)}k.security?.length&&(Z.security=k.security.map(le=>({scheme:le.scheme,values:Ce(le.values,w)}))),n.beforeRequest&&(Z.beforeSend=async le=>{try{await n.beforeRequest({...A,operation:k.operation,inputs:Ee(d),request:le})===!1&&(C="stopped by beforeRequest")}catch(be){C=bt("beforeRequest",be)}return!C&&void 0});let Ze=n.authenticate&&k.operation.source&&!k.security?.length,W;try{Ze&&(Z.credentials=await S(k.operation,"start"))}catch(le){C=bt("authenticate",le)}if(!C){W=await e.execute(k.operation,O,Z);let le=Ze&&Object.keys(Z.credentials||{});if(!C&&W.response?.status===401&&le?.length)try{let be=await S(k.operation,"unauthorized",le);Z.credentials={...Z.credentials,...be},W=await e.execute(k.operation,O,Z)}catch(be){C=bt("authenticate",be)}}N={...w,request:W?.request&&{url:W.request.url,method:W.request.method,headers:W.request.headers,body:O.body},response:W?.response&&{status:W.response.status,headers:W.headers,body:W.data===void 0?W.text:W.data}},C?_="hook":W?.error&&(_="request"),(j=C||(W?.missingPathParams?Sa(W.missingPathParams,k,w):W?.error?W.error.content[0].text:""))||(k.successCriteria||[]).length||W.response.ok||(j="a 2xx status (the step has no success criteria)",U=`HTTP ${W.response.status}`,_="criteria")}if(!j)for(let K of k.successCriteria||[]){let Z;try{Z=to(K,N)}catch(Ze){Z=!1,j=Ze.message}if(!Z){j||(j=K.condition,U=xa(K,N)),_="criteria";break}}if(n.checkResponse&&N.response&&!C){try{I=await n.checkResponse({...A,operation:k.operation,request:Ee(N.request),response:Ee(N.response)})||[]}catch(Z){C=bt("checkResponse",Z),j=C,_="hook"}let K=I.find(Z=>!Z.passed&&Z.severity==="error");K&&!j&&(j=K.message||K.check,_="check")}let M=j?"failure":"success",z;if(M==="success"){z={};for(let[K,Z]of Object.entries(k.outputs||{}))z[K]=Ce(Z,N)}if(n.afterResponse&&N.response)try{await n.afterResponse({...A,operation:k.operation,inputs:Ee(d),request:Ee(N.request),response:Ee(N.response),outcome:M,failedCriterion:j||void 0,outputs:Ee(z),checks:Ee(I)})}catch(K){C=bt("afterResponse",K),j=C,_="hook",M="failure",z=void 0}M==="success"&&(m[k.stepId]={outputs:z});let F=M==="success"?k.onSuccess:k.onFailure,q=C?void 0:(F||[]).find(K=>Ea(K.criteria,N));n.onStep?.({...A,...k.workflow&&{workflow:k.workflow},outcome:M,request:N.request,response:N.response,outputs:z,failedCriterion:j||void 0,...j&&{failedBy:_},...U&&j&&!C&&{got:U},action:q?{type:q.type,name:q.name,stepId:q.stepId}:null,checks:I});let X=(K,Z=!1)=>Ye(`Workflow ${o.workflowId} failed at step ${k.stepId}: ${K}`+(N.response?`
HTTP ${N.response.status}
${Ft(N.response.body)}`:""),{kind:"step",stepId:k.stepId,reason:K,failedBy:_,...Z&&{halted:Z}});if(C)return X(C,!0);if(M==="success"){if(!q)b++;else{if(q.type==="end")break;q.type==="goto"?b=E(q):b++}continue}let ee=Sr(j,U);if(!q||q.type==="end")return X(ee);if(q.type==="goto"){b=E(q);continue}let ae=q.stepId?y(q.stepId):b,me=`${k.stepId}:${q.name}`,he=(f.get(me)||0)+1;if(f.set(me,he),he>(q.retryLimit??1))return X(`${ee} (after ${q.retryLimit??1} retries)`);if(q.retryAfter){let K=i(q.retryAfter*1e3);await(p?Promise.race([K,p]):K)}b=ae}let R={};for(let[k,E]of Object.entries(o.outputs||{}))R[k]=Ce(E,{inputs:d,steps:m,workflows:c});return c[o.workflowId]={inputs:d,outputs:R},{content:[{type:"text",text:JSON.stringify(R,null,2)}],structuredContent:R}}function ja(e,t={}){return wa(e,{...t,runWorkflow:(r,n,o,s)=>no(r,n,o,{sleep:t.sleep,...s})})}function oo(e,t=0,r=0){let n=e.criteria||[],o,s;return o=n.length?n.map(i=>(function(a){let l=a.match(/^\$statusCode\s*==\s*(\d+)$/);return l?`status ${l[1]}`:a})(i.condition)).join(" and "):r>0?"otherwise":e.outcome==="failure"?t>1?"checks fail":t?"check fails":"request fails":t>1?"checks pass":t?"check passes":"request succeeds",e.type==="end"?s="stop the workflow":e.type==="goto"?s=e.stepId?`goto ${e.stepId}`:`run workflow ${e.workflowId}`:(s="retry",e.retryLimit&&(s+=` ${e.retryLimit}\xD7`),e.retryAfter&&(s+=`, ${e.retryAfter}s apart`),e.stepId&&(s+=` from ${e.stepId}`)),{when:o,does:s,name:e.name||"",tag:e.inherited?"Inherited":""}}function Ar(e,t,r){return["success","failure"].flatMap(n=>e.actions.filter(o=>o.outcome===n&&!o.shadowed&&(o.type==="goto"?o.stepId&&t.has(o.stepId):o.type==="retry"?!o.stepId||t.has(o.stepId):!1))).indexOf(r)}var Ta=" \u203A ",so=new Set(["happy","tour","report"]);function io(e,t){let r=[],n=0,o="",s=0;for(let i=0;i<e.length;i++){let a=e[i];o?a==="\\"?i++:a===o&&(o=""):a==="'"||a==='"'?o=a:a==="("?n++:a===")"?n--:n===0&&e.startsWith(t,i)&&(r.push(e.slice(s,i)),s=i+t.length,i+=t.length-1)}return r.push(e.slice(s)),r.map(i=>i.trim()).filter(Boolean)}var et=(e,t,r)=>e.every(n=>(function(o,s,i){let a={response:{status:s}},l=o.type||"simple";if(l==="regex"&&String(o.context).trim()==="$statusCode")try{return new RegExp(o.condition).test(String(s))}catch{return i}return l==="simple"?io(o.condition,"||").some(p=>io(p,"&&").every(c=>{if(!(function(u){let d=u.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g,"").match(/\$[^\s()&|=!<>]+/g);return!!d&&d.every(g=>g==="$statusCode")})(c))return i;try{return Jn(c,a)}catch{return i}})):i})(n,t,r));function Ir(e,t){return e.criteria.length?et(e.criteria,t,!0):t>=200&&t<300}function ao(e){let t=e.flatMap(r=>String(r.condition).match(/\b[1-5]\d\d\b/g)||[]);return[...new Set(t.map(Number))]}function lo(e,t){let r=s=>s>=200&&s<300,n=ao(e.criteria),o=[...t.filter(r),...n.filter(r),200,...n.filter(s=>!r(s)),...t.filter(s=>!r(s))];return o.find(s=>Ir(e,s))??o[0]}function co(e,t,r){let n=t.outcome==="success",o=l=>l>=200&&l<300,s=ao(t.criteria),i=n?[...s,...r.filter(o),...r.filter(l=>!o(l)),200]:[...s,...r.filter(l=>!o(l)),500,400,...r.filter(o)],a=e.actions.slice(0,e.actions.indexOf(t)).filter(l=>l.outcome===t.outcome&&!l.shadowed);return i.find(l=>(n?e.criteria.length?et(e.criteria,l,!0):o(l):e.criteria.length?!et(e.criteria,l,!1):!o(l))&&et(t.criteria,l,!0)&&!a.some(p=>et(p.criteria,l,!1)))??null}function uo(e){return(e||[]).map(t=>String(t).toUpperCase().replace(/^(\d)XX$/,"$100")).map(Number).filter(t=>t>=100&&t<600)}var _a=8;function Cr(e,t,r={}){let n={...r,outcomes:new Map},o=(function(a){let l=String(a??"").trim(),p=new Map,c=[];if(!l.includes(":")){let u=l.toLowerCase();return u&&!so.has(u)&&u!=="true"&&c.push(`animate="${l}" is not a mode or a scenario: playing "happy"`),{mode:so.has(u)?u:"happy",scenario:p,warnings:c}}for(let u of l.split(";")){let d=u.indexOf(":"),g=u.slice(0,d).trim(),h=u.slice(d+1).trim();d<0||!g||!h?u.trim()&&c.push(`animate: "${u.trim()}" is not "step:statuses" or "step:action"`):p.set(g,h)}return{mode:"scenario",scenario:p,warnings:c}})(t),{warnings:s}=o,i;if(o.mode==="report"){let a=(function(l,p){let c=l?.steps||[],u=new Set(c.map(m=>m.stepId)),d=(p?.log||[]).filter(m=>!m.stepId.includes(Ta)&&u.has(m.stepId));if(!d.length)return null;let g=[],h=new Map,y=0;for(let m=0;m<d.length;m++){let f=d[m],b=c.find(k=>k.stepId===f.stepId),$=f.outcome==="success";g.push({kind:"step",stepId:f.stepId,attempt:f.attempt||1,status:f.response?.status??"",outcome:$?"passed":"failed",retry:y}),y=0;let x=d[m+1],S=f.action?b.actions.find(k=>k.name&&k.name===f.action.name)||b.actions.find(k=>k.type===f.action.type&&(k.stepId||"")===(f.action.stepId||"")&&k.outcome===($?"success":"failure")):null;if(!x){let k=c.indexOf(b);if(f.action?.type==="goto"&&!u.has(f.action.stepId)){let E=S?.workflowId||f.action.stepId||f.action.workflowId||"";g.push({kind:"end",outcome:$?"passed":"failed",workflow:E})}else p.status==="passed"&&!f.action&&k===c.length-1?(g.push({kind:"line",from:f.stepId,to:"outputs",line:"seq"}),g.push({kind:"end",outcome:"passed"})):g.push({kind:"end",outcome:p.status==="passed"?"passed":"failed"});break}let R=S?Ar(b,u,S):-1;if(f.action?.type==="retry"){let k=`${f.stepId}:${f.action.name||""}`;y=(h.get(k)||0)+1,h.set(k,y)}R>=0&&(f.action.type==="retry"||f.action.type==="goto")?g.push({kind:"line",from:f.stepId,to:x.stepId,line:R}):c[c.indexOf(b)+1]?.stepId===x.stepId&&g.push({kind:"line",from:f.stepId,to:x.stepId,line:"seq"})}return g})(e,n.run);i=a?[{label:"Recorded run",caption:"",moves:a}]:[]}else if(o.mode==="tour"){i=[];let a=new Set,l=[];for(let p of za(e,n,s)){let c=y=>y.moves.some(m=>m.kind==="step"&&m.stepId===p.stepId),u=p.stepId&&!c(l[0]||{moves:[]})?l.find(c):null,d=u?new Map([...u.forced,...p.forced]):p.forced,{moves:g}=Er(e,d,n,s,0),h=JSON.stringify(g.map(({status:y,...m})=>m));a.has(h)||(a.add(h),l.push({forced:d,moves:g}),i.push({label:p.label,caption:p.caption,moves:g}))}}else{let a=(function(l,p,c){let u=l?.steps||[],d=new Map;for(let[g,h]of p){let y=u.find($=>$.stepId===g);if(!y){c.push(`animate: workflow ${l.workflowId} has no step "${g}"`);continue}let m=y.actions.find($=>$.name&&$.name===h&&!$.shadowed);if(m){d.set(g,{action:m});continue}let{strategy:f,codes:b}=vr(h);f==="random"?c.push(`animate: ${g}:${h} picks at random; scenarios use fixed status lists`):b.length&&b.every($=>/^[1-5]\d\d$/.test($))?d.set(g,{statuses:h}):c.push(`animate: step ${g} has no action "${h}", and it is not a status list`)}return d})(e,o.scenario,s);i=[{label:o.mode==="happy"?"Happy path":"Scenario",caption:"",moves:Er(e,a,n,s,0).moves}]}return{workflowId:e?.workflowId||"",mode:o.mode,variants:i,moves:i[0]?.moves||[],warnings:s}}function za(e,t,r){let n=[{label:"Happy path",caption:"Default path",forced:new Map}];for(let o of e?.steps||[]){let s=uo(t.responses?.(o));for(let i of["success","failure"]){let a=o.actions.filter(p=>p.outcome===i),l=a.filter(p=>!p.shadowed);for(let p of a){if(i==="success"&&p.type==="retry")continue;let c=p.name||`${i} action ${a.indexOf(p)+1}`;if(p.shadowed||co(o,p,s)===null){r.push(`animate="tour": ${o.stepId}'s action "${c}" can never run (an action before it always runs first)`);continue}let u=oo(p,o.criteria.length,l.indexOf(p)),d=`${o.stepId}: ${u.when} \u2192 ${u.does}`,g=y=>new Map([[o.stepId,{action:p,times:y}]]),{stepId:h}=o;if(p.type==="retry")n.push({label:"Retry \xB7 recovers",caption:`${d}, then succeeds`,forced:g(1),stepId:h}),n.push({label:"Retry \xB7 gives up",caption:`${d}, until retries run out`,forced:g(1/0),stepId:h});else{let y=`${p.type==="end"?"Ends early":"Goto"} \xB7 ${c}`;n.push({label:y,caption:d,forced:g(1/0),stepId:h})}}}}return n}function Er(e,t,r,n,o){let s=e?.steps||[],i=[];if(!s.length)return{moves:[{kind:"end",outcome:"passed"}]};let a=new Set(s.map(h=>h.stepId)),l=h=>s.findIndex(y=>y.stepId===h),p=new Map,c=new Map,u=new Set,d=0,g=0;for(;;){if(d>=s.length){i.push({kind:"line",from:s.at(-1).stepId,to:"outputs",line:"seq"}),i.push({kind:"end",outcome:"passed"});break}let h=s[d],y=`${d}|${s.map(A=>{let C=t.get(A.stepId),j=p.get(A.stepId)||0;return C?.statuses?j%vr(C.statuses).codes.length:C?.action&&C.times!==void 0&&C.times!==1/0?Math.min(j,C.times):0})}|${[...c]}`;if(u.has(y)){i.push({kind:"end",outcome:"loop",loopsBackTo:h.stepId});break}u.add(y);let m=(p.get(h.stepId)||0)+1;p.set(h.stepId,m);let f=uo(r.responses?.(h)),b=t.get(h.stepId);b?.action&&m>(b.times??1/0)&&(b=null);let $,x;b?.action?(x=b.action.outcome==="success",$=h.kind==="workflow"?"":co(h,b.action,f)??(x?lo(h,f):500)):b?.statuses?($=Number(qn(b.statuses,m-1)),x=Ir(h,$)):h.kind==="workflow"?($="",x=Pa(h,r,n,o)!=="failed"):($=lo(h,f),x=Ir(h,$)),i.push({kind:"step",stepId:h.stepId,attempt:m,status:$,outcome:x?"passed":"failed",retry:g}),g=0;let S=x?"success":"failure",R=h.actions.filter(A=>A.outcome===S&&!A.shadowed),k=b?.action?b.action:R.find(A=>et(A.criteria,Number($)||0,!1)),E=(A,C)=>i.push({kind:"line",from:h.stepId,to:A,line:C});if(!k||x&&k.type==="retry"){if(!x){i.push({kind:"end",outcome:"failed"});break}d+1<s.length&&E(s[d+1].stepId,"seq"),d++;continue}if(k.type==="end"){i.push({kind:"end",outcome:x?"passed":"failed"});break}if(k.type==="goto"){if(k.workflowId||!a.has(k.stepId)){i.push({kind:"end",outcome:x?"passed":"failed",workflow:k.workflowId||k.stepId});break}E(k.stepId,Ar(h,a,k)),d=l(k.stepId);continue}let T=`${h.stepId}:${k.name}`,w=(c.get(T)||0)+1;if(c.set(T,w),w>Math.min(k.retryLimit??1,10)){i.push({kind:"end",outcome:"failed"});break}let O=k.stepId||h.stepId;if(!a.has(O)){i.push({kind:"end",outcome:"failed"});break}E(O,Ar(h,a,k)),d=l(O),g=w}return{moves:i}}function Pa(e,t,r,n){let{outcomes:o}=t,s=e.workflowId;if(o.has(s))return o.get(s);let i=n<_a?t.graphOf?.(s):null;if(!i)return"passed";o.set(s,"passed");let{moves:a}=Er(i,new Map,t,r,n+1),l=a.at(-1)?.outcome==="failed"?"failed":"passed";return o.set(s,l),l}var Ua=1e3,Ma=400,La=250,Na=600,qa=2e3,Fa=700,Ba=e=>Math.max(La,e/100*Ma);function po(e,t=0){return e.kind==="step"?Ua:e.kind==="line"?Ba(t):e.kind==="start"?Na:e.kind==="variant"?Fa:qa}function Da(e,t,r=!0){if(e.loopsBackTo)return{box:e.loopsBackTo};let n=t.indexOf(e);if(t[n-1]?.to==="outputs"&&r)return{box:"outputs"};let o="";for(let s=n;s>=0&&!o;s--)t[s].kind==="step"&&(o=t[s].stepId);return{box:o}}function fo(e){let t=e?.variants||[];return t.flatMap(({label:r,caption:n,moves:o},s)=>(t.length>1?[{kind:"variant",index:s,count:t.length,label:r,caption:n}]:[]).concat({kind:"start",variant:s},{kind:"line",from:"inputs",line:"seq",to:o[0]?.stepId,variant:s},o.map((i,a)=>{let l=o[a+1],p=i.kind==="step"?i.retry>1:i.kind==="line"&&l?.retry>1;return{...i,fast:p,variant:s}})))}var Or=e=>`${e.from}:${e.line}`;function ho(e,t,r=!0){if(e.kind==="variant"){let{index:o,count:s,label:i,caption:a}=e;return{dot:null,begin:{clear:!0,variant:{index:o,count:s,label:i,caption:a}},finish:{}}}if(e.kind==="start")return{dot:{box:"inputs",edge:"bottom"},begin:{mark:["inputs","running"],start:"running"},finish:{mark:["inputs","passed"],start:"done"}};if(e.kind==="step"){let{running:o,state:s,text:i}=(function(l,p){let c=l.attempt>1?` \xD7${l.attempt}`:"",u=p.slice(p.indexOf(l)+1).find(y=>y.kind!=="line"),d=l.outcome==="failed"&&u?.kind==="step"&&u.retry>0,g=l.outcome==="passed"?"passed":d?"retry":"failed",h=l.status?` ${l.status}`:"";return{running:`RUN${c}`,state:g,text:`${ia[g]}${h}${c}`}})(e,t),a=e.stepId;return{dot:{box:a,edge:"top"},begin:{mark:[a,"running"],chip:{key:a,state:"running",text:o}},finish:{mark:[a,e.outcome],chip:{key:a,state:s,text:i}}}}if(e.kind==="line")return{dot:{line:Or(e)},begin:{},finish:{lit:Or(e)}};let{box:n}=Da(e,t,r);return{dot:n?{box:n,edge:"top",hidden:!0}:null,begin:{mark:n==="outputs"?["outputs","passed"]:void 0,end:n?{box:n,chip:e.loopsBackTo||e.outcome==="loop"?{state:"retry",text:"END"}:e.workflow?{state:"retry",text:"\u2192 GOTO"}:{state:e.outcome==="failed"?"failed":"passed",text:"END"}}:void 0,note:e.loopsBackTo?`Loops back to ${e.loopsBackTo}`:e.workflow?`Goes on in workflow ${e.workflow}`:""},finish:{}}}var Ha=4,mo=8,Wa=12,Ka=30,vt="http://www.w3.org/2000/svg",Va=500,go=["rf-anim-running","rf-anim-passed","rf-anim-failed"],Ja=class{constructor(e,t){this.host=e,this.hooks=t,this.state="idle",this.path=null,this.segments=[],this.variant=null,this.loop=1,this.speed=1,this.controls=!0,this.info="side",this.startPhase="idle",this.startFill=0,this.end=null,this.note="",this.held=new Set,this.marks=new Map,this.chips=new Map,this.lit=[],this.frame=0,this.svg=null,this.outOfSightSince=0,this.visibilityChange=()=>this.hold("hidden",document.hidden)}connect(){document.addEventListener("visibilitychange",this.visibilityChange),typeof IntersectionObserver<"u"&&(this.observer=new IntersectionObserver(e=>{let t=e.some(r=>r.isIntersecting);this.hold("offscreen",!t),t&&this.hooks.onVisible?.()}),this.observer.observe(this.host))}disconnect(){document.removeEventListener("visibilitychange",this.visibilityChange),this.observer?.disconnect(),this.observer=null,cancelAnimationFrame(this.frame),this.frame=0}setPath(e){this.stop(),this.path=e,this.segments=fo(e)}get playable(){return this.segments.length>0}play(){this.playable&&((this.state==="ended"||this.state==="idle")&&this.reset(),this.setState("playing"),this.schedule())}pause(){this.state==="playing"&&(this.setState("paused"),this.pointer(null))}restart(){this.reset(),this.play()}stop(){cancelAnimationFrame(this.frame),this.frame=0,this.marks.clear(),this.index=0,this.elapsed=0,this.loopsDone=0;for(let e of this.segments)e.started=!1;this.clearLayer(),this.setState("idle")}hold(e,t){t?this.held.add(e):this.held.delete(e),t&&this.pointer(null),t||this.schedule()}sync(){if(!this.playable)return;let e=this.svg;this.attach(),e===this.svg&&this.applyMarks(),this.state!=="idle"&&(this.caption(),this.state!=="playing"||this.held.size)&&this.drawCurrent()}setState(e){this.state!==e&&(this.state=e,this.applyMarks())}reset(){cancelAnimationFrame(this.frame),this.frame=0,this.index=0,this.elapsed=0,this.loopsDone=0;for(let e of this.segments)e.started=!1;this.clearMarks()}clearMarks(){this.marks.clear(),this.chips.clear(),this.lit=[],this.startPhase="idle",this.end=null,this.note="";let e=this.path?.variants.length===1?this.path.variants[0]:null;this.variant=e&&{index:0,count:1,label:e.label,caption:e.caption},this.caption(),this.applyMarks()}schedule(){this.frame||this.state!=="playing"||this.held.size||(this.last=0,this.frame=requestAnimationFrame(e=>this.tick(e)))}tick(e){if(this.frame=0,this.state!=="playing"||this.held.size)return;let t=this.last?Math.min(e-this.last,1e3):0;this.last=e,this.attach();let r=this.segments[this.index];r.started||this.begin(r),this.elapsed+=t*this.speed*(r.fast?6:1);let n=Math.min(1,this.elapsed/r.duration);if(this.draw(r,n),n>=1&&(this.finish(r),r.started=!1,this.elapsed=0,this.index++,this.index>=this.segments.length)){if(this.loopsDone++,this.loop!==1/0&&this.loopsDone>=this.loop){this.setState("ended"),this.pointer(null),this.hooks.onEnd?.(this.loopsDone);return}this.index=0,this.clearMarks()}this.pointer(this.focusStep(),e),this.frame=requestAnimationFrame(o=>this.tick(o))}attach(){let e=this.host.renderRoot?.querySelector(".flow-diagram svg.rf-svg");e&&e!==this.svg&&(this.svg=e,this.dot=document.createElementNS(vt,"circle"),this.dot.setAttribute("class","rf-anim-dot"),this.dot.setAttribute("part","animation-dot"),this.dot.setAttribute("r","6"),this.dot.setAttribute("aria-hidden","true"),this.dot.style.display="none",e.append(this.dot),this.applyMarks())}clearLayer(){this.svg?.querySelectorAll(".rf-anim-dot, .rf-anim-chips, .rf-anim-start, .rf-anim-end-at, .rf-anim-info").forEach(e=>e.remove()),this.svg?.classList.remove("rf-anim-on","rf-anim-paused"),this.svg?.querySelectorAll(".rf-anim-lit").forEach(e=>e.classList.remove("rf-anim-lit")),this.host.renderRoot?.querySelectorAll(".rf-anim-running, .rf-anim-passed, .rf-anim-failed").forEach(e=>e.classList.remove(...go)),this.svg=null,this.chips.clear(),this.lit=[],this.startPhase="idle",this.end=null,this.note="",this.variant=null,this.caption(),this.pointer(null)}box(e){return this.svg?e==="outputs"||e==="inputs"?this.svg.querySelector(`.rf-io.rf-${e}`):this.svg.querySelector(`.rf-step[data-step-id="${CSS.escape(e)}"]`):null}boxRect(e){let t=this.box(e)?.querySelector("rect");return t?t.getBBox():null}applyMarks(){if(!this.svg)return;this.svg.querySelectorAll(".rf-node").forEach(o=>{let s=["inputs","outputs"].find(l=>o.classList.contains(`rf-${l}`)),i=o.getAttribute("data-step-id")||s||"",a=this.marks.get(i);for(let l of go)o.classList.toggle(l,l===`rf-anim-${a}`)}),this.svg.classList.toggle("rf-anim-on",this.state!=="idle"),this.svg.classList.toggle("rf-anim-paused",this.state==="paused");let e=new Set(this.lit.map(o=>this.lineOf(o)));this.svg.querySelectorAll(".rf-seq, .rf-goto").forEach(o=>{o.classList.toggle("rf-anim-lit",e.has(o))}),this.svg.querySelector(".rf-anim-chips")?.remove();let t=document.createElementNS(vt,"g");t.setAttribute("class","rf-anim-chips"),t.setAttribute("aria-hidden","true");let r="",n=o=>{let s=this.boxRect(o);return s&&{x:s.x,y:s.y,w:s.width}};for(let[o,{state:s,text:i}]of this.chips){let a=n(o);a&&(r+=Mt(a,s,i))}t.innerHTML=r,this.dot?this.dot.before(t):this.svg.append(t),this.drawStart(n("inputs")),this.drawEnd(this.end&&n(this.end.box))}drawEnd(e){let t=this.svg.querySelector(".rf-anim-end-at");if(!e)return t?.remove();let{state:r,text:n}=this.end.chip,o=JSON.stringify([e,r,n]);t?.dataset.key!==o&&(t||((t=document.createElementNS(vt,"g")).setAttribute("class","rf-anim-end-at"),t.setAttribute("aria-hidden","true"),this.svg.append(t)),t.dataset.key=o,t.innerHTML=Mt(e,r,n,{at:{x:e.x+e.w/2,y:e.y},cls:"rf-anim-end"}))}drawInfo(){let e=this.svg.querySelector(".rf-anim-info"),t=this.boxRect("inputs"),r=this.info==="side",n=t&&(r&&t.x>=110?{x:mo,y:t.y,w:t.x-mo-Wa,h:t.height+Ka}:{x:t.x+t.width/2+8,y:t.y+t.height+5,w:t.width/2-8,h:22,under:1}),o=JSON.stringify(n);if(!n)return e?.remove();if(e?.dataset.key===o)return;e?.remove();let s=document.createElementNS(vt,"foreignObject");s.setAttribute("class","rf-anim-info"),s.dataset.key=o,s.setAttribute("x",n.x),s.setAttribute("y",n.y),s.setAttribute("width",n.w),s.setAttribute("height",n.h);let i=n.under?"":'<span class="flow-anim-caption" part="animation-label-descr" aria-live="off"><span class="flow-anim-text"></span></span>';s.innerHTML=`<div xmlns="http://www.w3.org/1999/xhtml" class="flow-anim${n.under?" flow-anim-under":""}" part="animation-label"><span class="flow-anim-head"><span class="flow-anim-label" part="animation-label-title" title="Simulated from the workflow's rules: no requests are sent">Simulated<span class="flow-sr">: no requests are sent</span></span>${n.under?"":'<span class="flow-anim-count" part="animation-label-count"></span>'}</span>${i}</div>`,this.svg.append(s),this.caption()}drawStart(e){this.drawInfo();let t=this.svg.querySelector(".rf-anim-start");if(!e)return t?.remove();let r=Ln(this.startPhase,this.controls),n=`${this.speed}\xD7`,o=this.state==="playing"||this.state==="paused",s=JSON.stringify([e,r,this.controls,n,this.state]);if(t?.dataset.key===s)return;let i=(c,u)=>`part="animation-${c}" role="button" tabindex="0" aria-label="${u}"`,a=this.controls?(function(c,u){let d=S=>Math.round(S*100)/100,g=u.map(S=>(S.chars||(S.text||"").length)*ca+22),h=g.reduce((S,R)=>S+R,0),y=c.y+8,m=Be/2,f=c.x+c.w-10-h,b=f,$="",x="";return u.forEach((S,R)=>{let k=g[R],E=R===0,T=R===u.length-1,w=`M${d(f+(E?m:0))} ${d(y)}H${d(f+k-(T?m:0))}`+(T?`a${m} ${m} 0 0 1 0 ${Be}`:`v${Be}`)+`H${d(f+(E?m:0))}`+(E?`a${m} ${m} 0 0 1 0 -26`:"")+"Z";$+=`<g class="rf-anim-chip rf-chip-${S.state} ${S.cls}" ${S.attrs} data-control="${S.name}"${S.icon?` data-icon="${S.icon}"`:""}><path class="rf-anim-seg" d="${w}"/>`+(S.sweep?`<clipPath id="${S.sweep}"><path d="${w}"/></clipPath><rect class="rf-anim-seg-fill" clip-path="url(#${S.sweep})" x="${d(f)}" y="${d(y)}" width="0" height="${Be}" data-full="${d(k)}"/>`:"")+(S.icon?`<path class="rf-anim-icon" d="${((O,A,C)=>O==="pause"?`M${A-5} ${C-5}h3.5v10h-3.5ZM${A+1.5} ${C-5}h3.5v10h-3.5Z`:`M${A-4} ${C-5}L${A+5} ${C}L${A-4} ${C+5}Z`)(S.icon,d(f+k/2),y+Be/2)}"/></g>`:`<text x="${d(f+k/2)}" y="${d(y+17.5)}" text-anchor="middle">${S.letters?[...S.text].map(O=>`<tspan>${O}</tspan>`).join(""):S.text}</text></g>`),E||(x+=`M${d(f)} ${d(y)}v${Be}`),f+=k}),$+`<path class="rf-anim-seg-line" d="${x}M${d(b+m)} ${d(y)}H${d(f-m)}a${m} ${m} 0 0 1 0 ${Be}H${d(b+m)}a${m} ${m} 0 0 1 0 -26Z"/>`})(e,[...o?[{state:"idle",icon:this.state==="playing"?"pause":"play",chars:2,name:"pause",cls:"rf-anim-btn rf-anim-pause-btn",attrs:i("pause",this.state==="playing"?"Pause animation":"Resume animation")}]:[],{state:"idle",text:n,chars:Math.max(Ha,n.length),name:"speed",cls:"rf-anim-btn rf-anim-speed-btn",attrs:i("speed",`Speed ${n}, change`)},{state:r.state,text:r.text,letters:!0,sweep:`${this.host.idPrefix||"rf"}-start-fill`,name:"start",cls:"rf-anim-btn rf-anim-start-btn",attrs:i("play","Play animation from the start")}]):Mt(e,r.state,r.text,{spin:!1}),l=this.host.renderRoot.activeElement,p=l?.parentNode===t?l.dataset.control:"";t||((t=document.createElementNS(vt,"g")).setAttribute("class","rf-anim-start"),this.dot?this.dot.before(t):this.svg.append(t)),t.dataset.key=s,t.innerHTML=a,this.fillStart(this.startPhase==="running"?this.startFill:0),p&&(t.querySelector(`[data-control="${p}"]`)||t.firstElementChild)?.focus()}fillStart(e){this.startFill=e,this.reduced&&(e=e<1?0:1);let t=this.svg?.querySelector(".rf-anim-start-btn .rf-anim-seg-fill");t?.setAttribute("width",String(Math.round(e*t.dataset.full*100)/100));let r=this.svg?.querySelectorAll(".rf-anim-start-btn tspan")||[],n=Math.ceil(e*r.length);r.forEach((o,s)=>o.classList.toggle("rf-on",s<n))}lineOf(e){return this.svg?this.svg.querySelector(`path[data-line="${CSS.escape(e)}"]`):null}get reduced(){return!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches}begin(e){e.started=!0,e.duration=po(e,(e.kind==="line"?this.lineOf(Or(e)):null)?.getTotalLength()),e.fx=ho(e,this.segments,!!this.box("outputs")),this.apply(e.fx.begin),e.kind==="step"&&this.hooks.onStep?.(e)}finish(e){this.apply(e.fx.finish)}apply(e){e.clear&&this.clearMarks(),e.variant&&(this.variant=e.variant,this.hooks.onVariant?.({...this.variant})),e.start&&(this.startPhase=e.start,e.start==="running"&&(this.startFill=0)),e.mark&&this.marks.set(...e.mark),e.chip&&this.chips.set(e.chip.key,e.chip),e.lit&&this.lit.push(e.lit),e.end&&(this.end=e.end),e.note&&(this.note=e.note),this.caption(),this.applyMarks()}drawCurrent(){let e=this.segments[this.index];e?.started&&this.draw(e,Math.min(1,this.elapsed/e.duration))}draw(e,t){if(e.kind==="start"&&this.fillStart(t),!this.dot)return;let{dot:r}=e.fx,n=null;if(r?.line){let s=this.lineOf(r.line);s&&(n=s.getPointAtLength(t*s.getTotalLength()))}else if(r&&!r.hidden){let s=this.boxRect(r.box);s&&(n={x:s.x+s.width/2,y:s.y+(r.edge==="bottom"?s.height:0)})}let o=n&&!this.reduced;this.dot.style.display=o?"":"none",o&&(this.dot.setAttribute("cx",String(n.x)),this.dot.setAttribute("cy",String(n.y)))}focusStep(){let e=this.segments[this.index];return!e||e.kind==="variant"||e.kind==="start"?"":e.kind==="step"?e.stepId:e.kind==="line"?e.to:this.end?.box||""}caption(){let{variant:e,note:t}=this,r=this.host.renderRoot,n=r?.querySelector(".flow-anim-caption");n&&(n.querySelector(".flow-anim-text").textContent=e?.label||"",r.querySelector(".flow-anim-count").textContent=e?.count>1?`${e.index+1}/${e.count}`:"",n.title=[e?.caption,t].filter(Boolean).join(" \xB7 "))}pointer(e,t=0){let r=this.host.renderRoot?.querySelector(".flow-anim-pointer");if(!r)return;let n=e&&this.box(e),o=this.host.renderRoot.querySelector(".flow-diagram"),s="";if(n&&o){let l=n.getBoundingClientRect(),p=o.getBoundingClientRect(),c=Math.max(p.top,0),u=Math.min(p.bottom,window.innerHeight),d=Math.max(p.left,0),g=Math.min(p.right,window.innerWidth);u>c&&g>d&&(l.bottom<c?s="up":l.top>u?s="down":l.right<d?s="left":l.left>g&&(s="right"),s&&(r.style.top=`${s==="up"?c+8:s==="down"?u-40:(c+u)/2-16}px`,r.style.left=`${s==="left"?d+8:s==="right"?g-8:(d+g)/2}px`,r.dataset.edge=s))}if(!s){this.outOfSightSince=0,r.hidden=!0;return}if(this.outOfSightSince||=t,t-this.outOfSightSince<Va)return;let i={up:"\u2191",down:"\u2193",left:"\u2190",right:"\u2192"}[s],a=e==="outputs"?"outputs":e;r.textContent=`${i} ${a}${this.variant?` \xB7 ${this.variant.label}`:""}`,r.title=r.textContent,r.setAttribute("aria-label",`Show the playing step: ${a}`),r.onclick=()=>this.hooks.reveal(n),r.hidden=!1}},yo=`/**
 * RapiDoc MCP workflow runtime: runs the compiled Arazzo workflows of a manifest (see
 * workflows.js) on top of runtime.js: runtime expressions, success criteria (simple, regex and
 * jsonpath), success and failure actions (end, goto, retry), steps that call another workflow,
 * \`x-security\` credentials, \`x-operation\` URLs and outputs. Kept apart from runtime.js so dist/rapidoc-min.js,
 * which exports operation tools only, carries no Arazzo code; dist/rapidoc-flow-min.js and
 * @rapidoc/mcp include it.
 *
 * This file is copied verbatim into exported MCP server projects that have workflows as
 * \`workflow-runtime.js\`, so it imports only \`./runtime.js\`.
 */
import { createMcpRuntime } from "./runtime.js";

function serialize(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * An MCP error result. \`failure\` says the same as data, for a caller in the same process that
 * words it its own way (\`rapidoc flow run\`, <rapi-flow>, a workflow that called this one): it is
 * not enumerable, so it never goes out with the MCP result.
 * @param {string} text
 * @param {{ kind: "not-found" | "depth" | "missing-inputs" | "stopped" | "step-limit" | "step",
 *   stepId?: string, reason?: string, missingInputs?: string[], halted?: boolean }} [failure]
 */
function errorResult(text, failure) {
  const result = { isError: true, content: [{ type: "text", text }] };
  if (failure) Object.defineProperty(result, "failure", { value: failure, enumerable: false });
  return result;
}

// ---- Arazzo runtime expressions ----

/** RFC 6901 JSON pointer lookup; "" is the whole value. */
function pointer(value, path) {
  if (!path) return value;
  let node = value;
  for (const raw of path.split("/").slice(1)) {
    const key = raw.replace(/~1/g, "/").replace(/~0/g, "~");
    if (node === null || typeof node !== "object") return undefined;
    node = node[key];
  }
  return node;
}

function walk(value, keys) {
  let node = value;
  for (const key of keys) {
    if (node === null || typeof node !== "object") return undefined;
    node = node[key];
  }
  return node;
}

/**
 * One Arazzo runtime expression against the step context: \`$inputs.x\`, \`$steps.id.outputs.x\`,
 * \`$workflows.id.outputs.x\`, \`$outputs.x\` (a workflow step's called workflow), \`$statusCode\`, \`$response.body\` (\`#/pointer\`), \`$response.header.Name\`, \`$request.body\`,
 * \`$request.header.Name\`, \`$url\`, \`$method\`.
 */
export function evaluateExpression(expr, ctx) {
  const m = String(expr).match(/^\\$([A-Za-z]+)((?:\\.[^.#\\s]+)*)(?:#(.*))?$/);
  if (!m) return undefined;
  const [, root, dotted, ptr] = m;
  const keys = dotted ? dotted.slice(1).split(".") : [];
  switch (root) {
    case "inputs":
      return walk(ctx.inputs || {}, keys);
    case "steps":
      return walk(ctx.steps || {}, keys);
    // The workflows run so far ($workflows.<id>.outputs.x), and in a step that calls a workflow,
    // that workflow's outputs ($outputs.x)
    case "workflows":
      return walk(ctx.workflows || {}, keys);
    case "outputs":
      return walk(ctx.outputs || {}, keys);
    case "statusCode":
      return ctx.response?.status;
    case "url":
      return ctx.request?.url;
    case "method":
      return ctx.request?.method;
    case "response":
    case "request": {
      const msg = ctx[root];
      if (!msg) return undefined;
      const [part, ...rest] = keys;
      if (part === "body") return walk(pointer(msg.body, ptr || ""), rest);
      if (part === "header" || part === "headers") {
        const name = rest.join(".").toLowerCase();
        const headers = msg.headers || {};
        const hit = Object.keys(headers).find((h) => h.toLowerCase() === name);
        return hit === undefined ? undefined : headers[hit];
      }
      if (part === "query" || part === "path") return walk(msg[part] || {}, rest);
      return undefined;
    }
    default:
      return undefined;
  }
}

const WHOLE_EXPRESSION = /^\\$[A-Za-z][^\\s{}]*$/;

/** A parameter or payload value with its expressions filled in; \`{$expr}\` inside text is interpolated. */
export function resolveValue(value, ctx) {
  if (typeof value === "string") {
    if (WHOLE_EXPRESSION.test(value)) return evaluateExpression(value, ctx);
    return value.replace(/\\{(\\$[^{}]+)\\}/g, (_, expr) => {
      const v = evaluateExpression(expr, ctx);
      return v === undefined || v === null ? "" : serialize(v);
    });
  }
  if (Array.isArray(value)) return value.map((v) => resolveValue(v, ctx));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = resolveValue(v, ctx);
    return out;
  }
  return value;
}

// ---- Simple conditions: \`$statusCode == 200 && $response.body#/status != 'placed'\` ----

function tokenize(condition) {
  const tokens = [];
  const re =
    /\\s*(?:(&&|\\|\\||==|!=|<=|>=|<|>|!|\\(|\\))|('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")|(-?\\d+(?:\\.\\d+)?)|(\\$[^\\s()&|=!<>]+)|(true|false|null))/y;
  let last = 0;
  for (;;) {
    re.lastIndex = last;
    const m = re.exec(condition);
    if (!m) break;
    last = re.lastIndex;
    if (m[1]) tokens.push({ op: m[1] });
    else if (m[2]) tokens.push({ value: m[2].slice(1, -1).replace(/\\\\(.)/g, "$1") });
    else if (m[3]) tokens.push({ value: Number(m[3]) });
    else if (m[4]) tokens.push({ expr: m[4] });
    else if (m[5]) tokens.push({ value: m[5] === "true" ? true : m[5] === "false" ? false : null });
  }
  if (condition.slice(last).trim()) throw new Error(\`Cannot parse condition "\${condition}"\`);
  return tokens;
}

/** \`==\` in a simple condition: null and a missing value are the same; numbers and strings compare as text. */
function looseEquals(a, b) {
  if (a === b) return true;
  const missing = (v) => v === null || v === undefined;
  if (missing(a) || missing(b)) return missing(a) && missing(b);
  if (typeof a === "object" || typeof b === "object")
    return JSON.stringify(a) === JSON.stringify(b);
  return String(a) === String(b);
}

/** Evaluates a simple Arazzo condition. Throws when it cannot be parsed. */
export function evaluateCondition(condition, ctx) {
  const tokens = tokenize(condition);
  let i = 0;
  const peek = () => tokens[i];
  const takeOp = (...ops) => (peek()?.op && ops.includes(peek().op) ? tokens[i++].op : null);
  const unary = () => {
    if (takeOp("!")) return !unary();
    if (takeOp("(")) {
      const v = or();
      if (!takeOp(")")) throw new Error(\`Missing ) in "\${condition}"\`);
      return v;
    }
    const t = tokens[i++];
    if (!t || t.op) throw new Error(\`Unexpected \${t ? t.op : "end"} in "\${condition}"\`);
    return t.expr !== undefined ? evaluateExpression(t.expr, ctx) : t.value;
  };
  const cmp = () => {
    const left = unary();
    const op = takeOp("==", "!=", "<=", ">=", "<", ">");
    if (!op) return left;
    const right = unary();
    if (op === "==") return looseEquals(left, right);
    if (op === "!=") return !looseEquals(left, right);
    const [a, b] = [Number(left), Number(right)];
    if (op === "<") return a < b;
    if (op === ">") return a > b;
    if (op === "<=") return a <= b;
    return a >= b;
  };
  const and = () => {
    let v = cmp();
    while (takeOp("&&")) v = cmp() && v;
    return v;
  };
  const or = () => {
    let v = and();
    while (takeOp("||")) v = and() || v;
    return v;
  };
  const result = or();
  if (i < tokens.length) throw new Error(\`Unexpected \${tokens[i].op ?? "token"} in "\${condition}"\`);
  return Boolean(result);
}

// ---- JSONPath (RFC 9535), for jsonpath criteria: \`$.items[?@.price < 10]\` ----

const NOTHING = Symbol("nothing");

function children(node) {
  if (Array.isArray(node)) return node;
  if (node && typeof node === "object") return Object.values(node);
  return [];
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && deepEqual(a[k], b[k]));
}

function lessThan(a, b) {
  return (typeof a === "number" && typeof b === "number") ||
    (typeof a === "string" && typeof b === "string")
    ? a < b
    : false;
}

function compareValues(a, op, b) {
  const eq = a === NOTHING || b === NOTHING ? a === b : deepEqual(a, b);
  if (op === "==") return eq;
  if (op === "!=") return !eq;
  if (op === "<") return lessThan(a, b);
  if (op === ">") return lessThan(b, a);
  if (op === "<=") return eq || lessThan(a, b);
  return eq || lessThan(b, a);
}

function regexTest(value, pattern, whole) {
  if (typeof value !== "string" || typeof pattern !== "string") return false;
  try {
    return new RegExp(whole ? \`^(?:\${pattern})$\` : pattern, "u").test(value);
  } catch {
    return false;
  }
}

/** The RFC 9535 functions: name \u2192 [implementation, kind of each argument]. */
const JSONPATH_FUNCTIONS = {
  length: [
    (v) =>
      typeof v === "string"
        ? [...v].length
        : Array.isArray(v)
          ? v.length
          : v && typeof v === "object"
            ? Object.keys(v).length
            : NOTHING,
    ["value"],
  ],
  count: [(nodes) => nodes.length, ["nodes"]],
  value: [(nodes) => (nodes.length === 1 ? nodes[0] : NOTHING), ["nodes"]],
  match: [(v, re) => regexTest(v, re, true), ["value", "value"]],
  search: [(v, re) => regexTest(v, re, false), ["value", "value"]],
};

/** Compiles a JSONPath query to a function of the root value that returns the selected nodes. */
function compileJsonPath(src) {
  let i = 0;
  const fail = (what) => {
    throw new Error(\`Cannot parse JSONPath "\${src}": \${what} at \${i}\`);
  };
  const ws = () => {
    while (/\\s/.test(src[i] || "")) i++;
  };
  const eat = (text) => (src.startsWith(text, i) ? ((i += text.length), true) : false);
  const expect = (text) => eat(text) || fail(\`expected \${text}\`);
  const match = (re) => {
    re.lastIndex = i;
    const m = re.exec(src);
    if (m) i = re.lastIndex;
    return m?.[0];
  };
  const name = () => match(/[A-Za-z_\\u0080-\uFFFF][\\w\\u0080-\uFFFF]*/y) ?? fail("expected a member name");
  const string = () => {
    const quote = src[i++];
    let out = "";
    while (i < src.length && src[i] !== quote) {
      if (src[i] !== "\\\\") {
        out += src[i++];
        continue;
      }
      const c = src[i + 1];
      i += 2;
      if (c === "u") {
        out += String.fromCharCode(parseInt(src.slice(i, i + 4), 16));
        i += 4;
      } else out += { b: "\\b", f: "\\f", n: "\\n", r: "\\r", t: "\\t" }[c] ?? c;
    }
    expect(quote);
    return out;
  };
  const integer = () => {
    const text = match(/-?\\d+/y);
    return text === undefined ? undefined : Number(text);
  };

  const member = (key) => (node, out) => {
    if (node && typeof node === "object" && !Array.isArray(node) && Object.hasOwn(node, key))
      out.push(node[key]);
  };
  const wildcard = (node, out) => out.push(...children(node));
  const index = (n) => (node, out) => {
    if (!Array.isArray(node)) return;
    const at = n < 0 ? node.length + n : n;
    if (at >= 0 && at < node.length) out.push(node[at]);
  };
  const slice = (start, end, step) => (node, out) => {
    if (!Array.isArray(node) || step === 0) return;
    const len = node.length;
    const norm = (v) => (v < 0 ? len + v : v);
    if (step > 0) {
      const lo = Math.min(Math.max(norm(start ?? 0), 0), len);
      const hi = Math.min(Math.max(norm(end ?? len), 0), len);
      for (let k = lo; k < hi; k += step) out.push(node[k]);
    } else {
      const hi = Math.min(Math.max(norm(start ?? len - 1), -1), len - 1);
      const lo = Math.min(Math.max(norm(end ?? -len - 1), -1), len - 1);
      for (let k = hi; k > lo; k += step) out.push(node[k]);
    }
  };

  const bracket = () => {
    expect("[");
    const selectors = [];
    do {
      ws();
      const c = src[i];
      if (c === "'" || c === '"') selectors.push(member(string()));
      else if (eat("*")) selectors.push(wildcard);
      else if (eat("?")) {
        const test = logicalOr();
        selectors.push((node, out, root) => {
          for (const child of children(node)) if (test(child, root)) out.push(child);
        });
      } else {
        const start = integer();
        ws();
        if (src[i] !== ":") {
          if (start === undefined) fail("expected a selector");
          selectors.push(index(start));
        } else {
          i++;
          ws();
          const end = integer();
          ws();
          let step = 1;
          if (eat(":")) {
            ws();
            step = integer() ?? 1;
          }
          selectors.push(slice(start, end, step));
        }
      }
      ws();
    } while (eat(","));
    expect("]");
    return selectors;
  };

  const segments = () => {
    const list = [];
    for (;;) {
      const save = i;
      ws();
      if (eat("..")) {
        const selectors = src[i] === "[" ? bracket() : eat("*") ? [wildcard] : [member(name())];
        list.push({ descendants: true, selectors });
      } else if (src[i] === "[") list.push({ selectors: bracket() });
      else if (eat(".")) list.push({ selectors: [eat("*") ? wildcard : member(name())] });
      else {
        i = save;
        return list;
      }
    }
  };

  const apply = (list, nodes, root) => {
    for (const seg of list) {
      const next = [];
      const visit = (node) => {
        for (const select of seg.selectors) select(node, next, root);
        if (seg.descendants) for (const child of children(node)) visit(child);
      };
      for (const node of nodes) visit(node);
      nodes = next;
    }
    return nodes;
  };

  // Operands of a filter: { kind: "nodes" | "value" | "logical", get(current, root) }
  const operand = () => {
    ws();
    const c = src[i];
    if (c === "@" || c === "$") {
      i++;
      const list = segments();
      return { kind: "nodes", get: (cur, root) => apply(list, [c === "@" ? cur : root], root) };
    }
    if (c === "'" || c === '"') {
      const v = string();
      return { kind: "value", get: () => v };
    }
    const literal = match(/-?(?:0|[1-9]\\d*)(?:\\.\\d+)?(?:[eE][-+]?\\d+)?|true\\b|false\\b|null\\b/y);
    if (literal !== undefined) {
      const v = JSON.parse(literal);
      return { kind: "value", get: () => v };
    }
    const fn = match(/[a-z][a-z0-9_]*(?=\\()/y);
    if (!fn || !JSONPATH_FUNCTIONS[fn]) fail(fn ? \`unknown function \${fn}()\` : "expected a value");
    const [impl, params] = JSONPATH_FUNCTIONS[fn];
    expect("(");
    const args = [];
    do args.push(operand());
    while ((ws(), eat(",")));
    expect(")");
    if (args.length !== params.length) fail(\`\${fn}() takes \${params.length} arguments\`);
    return {
      kind: fn === "match" || fn === "search" ? "logical" : "value",
      get: (cur, root) =>
        impl(
          ...args.map((a, k) => (params[k] === "nodes" ? a.get(cur, root) : single(a, cur, root))),
        ),
    };
  };
  const single = (o, cur, root) => {
    const v = o.get(cur, root);
    if (o.kind !== "nodes") return v;
    return v.length === 1 ? v[0] : NOTHING;
  };
  const basic = () => {
    ws();
    if (eat("!")) {
      const inner = basic();
      return (cur, root) => !inner(cur, root);
    }
    if (eat("(")) {
      const inner = logicalOr();
      ws();
      expect(")");
      return inner;
    }
    const left = operand();
    ws();
    const op = ["==", "!=", "<=", ">=", "<", ">"].find((o) => src.startsWith(o, i));
    if (!op) {
      if (left.kind === "nodes") return (cur, root) => left.get(cur, root).length > 0;
      if (left.kind === "logical") return (cur, root) => left.get(cur, root) === true;
      fail("expected a comparison");
    }
    i += op.length;
    const right = operand();
    return (cur, root) => compareValues(single(left, cur, root), op, single(right, cur, root));
  };
  const chain = (next, token, both) => () => {
    let test = next();
    for (;;) {
      ws();
      if (!eat(token)) return test;
      const [a, b] = [test, next()];
      test = (cur, root) => both(a(cur, root), () => b(cur, root));
    }
  };
  const logicalAnd = chain(basic, "&&", (a, b) => a && b());
  const logicalOr = chain(logicalAnd, "||", (a, b) => a || b());

  ws();
  expect("$");
  const list = segments();
  ws();
  if (i < src.length) fail("unexpected text");
  return (root) => apply(list, [root], root);
}

const compiledPaths = new Map();

/** The nodes a JSONPath query selects in a value. Throws when the query can't be parsed. */
export function queryJsonPath(query, value) {
  let run = compiledPaths.get(query);
  if (!run) {
    run = compileJsonPath(query);
    compiledPaths.set(query, run);
  }
  return run(value);
}

const COMPARISONS = ["==", "!=", "<=", ">=", "<", ">"];

/** A value found in a response, short enough for one line: \`'placed'\`, \`42\`, \`nothing\`. */
function describeValue(value) {
  if (value === undefined) return "nothing";
  const text = typeof value === "string" ? \`'\${value}'\` : JSON.stringify(value);
  return text.length > 80 ? \`\${text.slice(0, 79)}\u2026\` : text;
}

/**
 * What a step found where a success criterion failed, for "expected <condition>, got <found>":
 * the value of the one expression a simple comparison checks (\`$response.body#/status ==
 * 'approved'\` \u2192 \`'placed'\`), or the response's status (\`HTTP 503\`) for \`$statusCode\`, a condition
 * that is not one comparison, and regex and jsonpath criteria. Empty without a response.
 */
export function describeFound(criterion, ctx) {
  const status = ctx.response ? \`HTTP \${ctx.response.status}\` : "";
  if ((criterion.type || "simple") !== "simple") return status;
  let tokens;
  try {
    tokens = tokenize(criterion.condition);
  } catch {
    return status;
  }
  if (tokens.length !== 3 || !COMPARISONS.includes(tokens[1].op)) return status;
  const exprs = [tokens[0], tokens[2]].filter((t) => t.expr !== undefined);
  if (exprs.length !== 1 || exprs[0].expr === "$statusCode") return status;
  try {
    return describeValue(evaluateExpression(exprs[0].expr, ctx));
  } catch {
    return status;
  }
}

/**
 * The path parameters the runtime found no value for, traced to the step: "path parameter petId
 * has no value: the step sets it from $inputs.petId, which was not given".
 */
function missingParameters(names, step, ctx) {
  return names
    .map((name) => {
      const p = (step.parameters || []).find((x) => x.name === name && x.in !== "query");
      const head = \`path parameter \${name} has no value\`;
      if (!p) return \`\${head}: the step does not set it\`;
      if (typeof p.value !== "string" || !p.value.startsWith("$")) return head;
      const input = /^\\$inputs\\.([^.#\\s]+)$/.exec(p.value);
      if (input && ctx.inputs?.[input[1]] === undefined)
        return \`\${head}: the step sets it from \${p.value}, which was not given\`;
      const output = /^\\$steps\\.([^.]+)\\.outputs\\./.exec(p.value);
      if (output)
        return \`\${head}: the step sets it from \${p.value}, which step \${output[1]} did not give\`;
      return \`\${head}: the step sets it from \${p.value}, which has no value\`;
    })
    .join("; ");
}

/**
 * The workflows a step reads with \`$workflows.<id>\` that have not run: their values would be sent
 * empty. \`rapidoc flow run\` runs a workflow's dependsOn first; an MCP agent or <rapi-flow> runs one
 * workflow at a time.
 */
const workflowRefsCache = new WeakMap();
function workflowsNotRun(step, workflowsCtx) {
  let ids = workflowRefsCache.get(step);
  if (!ids) {
    const text = JSON.stringify([
      step.parameters,
      step.requestBody,
      step.operation?.url,
      step.security,
    ]);
    ids = [...new Set([...text.matchAll(/\\$workflows\\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]))];
    workflowRefsCache.set(step, ids);
  }
  return ids.filter((id) => !workflowsCtx[id]);
}

/** A failed criterion as a sentence: "expected <condition>, got <found>", or the criterion alone. */
export function describeFailure(failedCriterion, got) {
  return got ? \`expected \${failedCriterion}, got \${got}\` : failedCriterion;
}

/**
 * One success criterion: \`simple\` (a condition), \`regex\` (the condition is a regular expression
 * the context's value must match) or \`jsonpath\` (the condition is a JSONPath query that must
 * select something in the context's value). Throws when the condition can't be parsed.
 */
export function evaluateCriterion(criterion, ctx) {
  const type = criterion.type || "simple";
  if (type === "simple") return evaluateCondition(criterion.condition, ctx);
  const value = evaluateExpression(criterion.context, ctx);
  if (type === "regex") {
    if (value === undefined || value === null) return false;
    return new RegExp(criterion.condition).test(serialize(value));
  }
  if (value === undefined) return false;
  if (queryJsonPath(criterion.condition, value).length) return true;
  // \`$[?count(@.pets) > 0]\` against a response body (Arazzo's own example) tests the body
  // itself, which RFC 9535 would only do for an array: try the value as an array's one item too
  return (
    /^\\s*\\$\\s*\\[\\s*\\?/.test(criterion.condition) &&
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    queryJsonPath(criterion.condition, [value]).length > 0
  );
}

/** Sets the value at a JSON pointer inside a payload (an Arazzo request body replacement). */
function replaceAt(payload, target, value) {
  const keys = String(target)
    .split("/")
    .slice(1)
    .map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (!keys.length) return value;
  const root = Array.isArray(payload) ? [...payload] : { ...payload };
  let node = root;
  for (const [i, key] of keys.entries()) {
    if (i === keys.length - 1) {
      node[key] = value;
      break;
    }
    const next = node[key];
    node[key] = Array.isArray(next) ? [...next] : { ...next };
    node = node[key];
  }
  return root;
}

const MAX_STEP_RUNS = 1000;

/** A copy a hook can't change the run through; bodies are JSON or text. */
function copy(value) {
  if (value === undefined) return value;
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value));
  }
}

function hookError(name, err) {
  return \`\${name} failed: \${err?.message ?? String(err)}\`;
}

function evaluateAll(criteria, ctx) {
  return (criteria || []).every((c) => {
    try {
      return evaluateCriterion(c, ctx);
    } catch {
      return false;
    }
  });
}

/** How deep workflows may call workflows: a workflow that calls itself stops here. */
const MAX_WORKFLOW_DEPTH = 16;

/** What an authenticate hook returns, as the runtime's credentials take it. */
function credentialOf(result) {
  if (result === undefined || result === null || result === false) return null;
  if (typeof result === "string") return result;
  if (typeof result !== "object") return null;
  if (result.apiKey !== undefined) return String(result.apiKey);
  if (result.username !== undefined || result.password !== undefined)
    return { username: result.username ?? "", password: result.password ?? "" };
  if (result.token !== undefined) return String(result.token);
  if (result.accessToken !== undefined) return String(result.accessToken);
  return null;
}

/**
 * The scheme ids an operation's security asks for: those of its first alternative that isn't
 * empty (an empty one is anonymous access).
 */
function schemeIdsOf(operation) {
  const alternative = (operation.security || []).find((alt) => alt && Object.keys(alt).length);
  return alternative ? Object.keys(alternative) : [];
}

/**
 * Runs a workflow tool. Pass as createMcpRuntime's \`runWorkflow\` option, or use
 * createMcpWorkflowRuntime().
 *
 * @param {object} runtime from createMcpRuntime()
 * @param {object} tool a manifest tool with \`workflow\`
 * @param {object} args the workflow inputs
 * @param {object} [hooks]
 * @param {Function} [hooks.onStepStart] gets \`{ workflowId, stepId, attempt }\` before each request
 * @param {Function} [hooks.onStep] gets \`{ workflowId, stepId, attempt, outcome, request,
 *   response, outputs, failedCriterion, action, checks }\` after each step run; a step that calls a
 *   workflow has \`workflow\` (its id) and no request or response
 * @param {(ms: number) => Promise<void>} [hooks.sleep] waits between retries (default setTimeout)
 * @param {Function} [hooks.requestHeaders] gets \`{ workflowId, stepId, attempt, operation }\` and
 *   returns extra headers for that request (a mock's \`Prefer: code=503\`, say), or nothing
 * @param {number} [hooks.maxStepRuns=1000] how many steps a run may take, retries and gotos
 *   included, before it stops; a goto back to an earlier step can otherwise loop for ever (a mock
 *   that always answers the same, say). The error names the last jump back.
 * @param {AbortSignal} [hooks.signal] stops the run before its next step (or during a retry's
 *   wait); the request in flight finishes first
 * @param {Function} [hooks.beforeRequest] gets \`{ workflowId, stepId, attempt, operation, inputs,
 *   request }\` before each request, retries included, with the credentials applied; may change
 *   \`request\` (\`url\`, \`headers\`, \`body\` as sent, a string) in place, for instance to sign it, and
 *   may be async. Returning false stops the workflow: the step fails as "stopped by beforeRequest".
 * @param {Function} [hooks.afterResponse] gets \`{ workflowId, stepId, attempt, operation, inputs,
 *   request, response, outcome, failedCriterion, outputs, checks }\` after each response, its
 *   success criteria and its checks; may be async. It sees copies, so it can't change the response
 *   or the outcome.
 * @param {Function} [hooks.authenticate] gets \`{ schemeId, scheme, source, workflowId, reason }\`
 *   the first time a step needs a security scheme's credentials (\`reason: "start"\`), and again
 *   when a request using them gets HTTP 401 (\`reason: "unauthorized"\`), after which the request is
 *   sent once more; returns \`{ token }\`, \`{ apiKey }\` or \`{ username, password }\`, or nothing to
 *   use the runtime's own credentials. Not called for a step with \`x-security\`, whose credentials
 *   the workflow sets itself.
 * @param {Map} [hooks.authCache] keeps what authenticate returned, by scheme id: pass the same Map
 *   to every workflow of a run so it asks once per run
 * @param {Function} [hooks.checkResponse] gets \`{ workflowId, stepId, attempt, operation, request,
 *   response }\` (copies) after the success criteria, and returns checks \`{ check, passed,
 *   severity, message }\`: one with \`severity: "error"\` that didn't pass fails the step. The
 *   response checks of \`rapidoc flow run\` (status code, content type, headers, schema).
 * @param {Record<string, object>} [hooks.workflows] the workflows run so far, \`{ inputs, outputs }\`
 *   by id, which \`$workflows.<id>\` reads; each workflow that finishes adds itself. Share one object
 *   across the workflows of a document.
 *
 * A hook that throws fails its step and stops the workflow, with the hook's error as the reason.
 * Steps of a workflow called by a step have \`calledFrom: { workflowId, stepId }\` in their events.
 * @returns {Promise<object>} the MCP result: the workflow's outputs as \`structuredContent\`, or an
 *   error result naming the step, the failed criterion and the response
 */
export async function runWorkflow(runtime, tool, args, hooks = {}) {
  const workflow = runtime.manifest.workflows?.[tool.workflow];
  if (!workflow)
    return errorResult(\`Workflow "\${tool.workflow}" is not in the manifest\`, { kind: "not-found" });
  const depth = hooks.depth || 0;
  if (depth > MAX_WORKFLOW_DEPTH) {
    return errorResult(
      \`Workflow \${workflow.workflowId} is called \${MAX_WORKFLOW_DEPTH} workflows deep: a workflow that calls itself?\`,
      { kind: "depth" },
    );
  }
  const sleep = hooks.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const maxRuns = hooks.maxStepRuns || MAX_STEP_RUNS;
  const { signal } = hooks;
  const stopped =
    signal && new Promise((resolve) => signal.addEventListener("abort", resolve, { once: true }));
  const workflowsCtx = hooks.workflows || {};
  const authCache = hooks.authCache || new Map();
  // A caller (an AI agent, say) may leave out inputs that have a default: fill those in, as a
  // form would
  const inputs = {};
  for (const [name, schema] of Object.entries(workflow.inputs?.properties || {})) {
    if (schema && schema.default !== undefined) inputs[name] = schema.default;
  }
  for (const [name, value] of Object.entries(args || {})) {
    if (value !== undefined) inputs[name] = value;
  }
  const required = (workflow.inputs?.required || []).filter((name) => inputs[name] === undefined);
  if (required.length)
    return errorResult(\`missing input\${required.length > 1 ? "s" : ""} \${required.join(", ")}\`, {
      kind: "missing-inputs",
      missingInputs: required,
    });

  const steps = workflow.steps;
  const indexOf = (stepId) => steps.findIndex((s) => s.stepId === stepId);
  const stepsCtx = {};
  const attempts = new Map();
  let index = 0;
  let runs = 0;
  // The last goto to the same or an earlier step, to say where a run that never ends went round
  let jumpBack = null;

  /** Credentials from the authenticate hook for an operation, asked for once per scheme. */
  const authenticate = async (operation, reason, only) => {
    const credentials = {};
    for (const schemeId of only || schemeIdsOf(operation)) {
      if (reason === "start" && authCache.has(schemeId)) {
        const kept = authCache.get(schemeId);
        if (kept !== null) credentials[schemeId] = kept;
        continue;
      }
      const scheme = runtime.manifest.sources?.[operation.source]?.securitySchemes?.[schemeId];
      const result = await hooks.authenticate({
        schemeId,
        scheme: copy(scheme),
        source: operation.source,
        workflowId: workflow.workflowId,
        reason,
      });
      const credential = credentialOf(result);
      authCache.set(schemeId, credential);
      if (credential !== null) credentials[schemeId] = credential;
    }
    return credentials;
  };

  while (index >= 0 && index < steps.length) {
    if (signal?.aborted) {
      return errorResult(
        \`Workflow \${workflow.workflowId} was stopped before step \${steps[index].stepId}\`,
        { kind: "stopped", stepId: steps[index].stepId, halted: true },
      );
    }
    if (++runs > maxRuns) {
      const loop = jumpBack
        ? \`: it kept going back from \${jumpBack.from} to \${jumpBack.to}\${jumpBack.name ? \` (\${jumpBack.name})\` : ""}\`
        : "";
      return errorResult(\`Workflow \${workflow.workflowId} stopped after \${maxRuns} steps\${loop}\`, {
        kind: "step-limit",
        halted: true,
      });
    }
    const step = steps[index];
    const goto = (action) => {
      const to = indexOf(action.stepId);
      if (to <= index) jumpBack = { from: step.stepId, to: action.stepId, name: action.name };
      return to;
    };
    const attempt = (attempts.get(step.stepId) || 0) + 1;
    attempts.set(step.stepId, attempt);
    const ctx = { inputs, steps: stepsCtx, workflows: workflowsCtx };
    const stepArgs = {};
    for (const p of step.parameters || []) stepArgs[p.name] = resolveValue(p.value, ctx);
    if (step.requestBody) {
      let payload = resolveValue(step.requestBody.payload, ctx);
      for (const r of step.requestBody.replacements || []) {
        payload = replaceAt(payload, r.target, resolveValue(r.value, ctx));
      }
      stepArgs.body = payload;
    }
    const event = {
      workflowId: workflow.workflowId,
      stepId: step.stepId,
      attempt,
      ...(hooks.calledFrom && { calledFrom: hooks.calledFrom }),
    };
    hooks.onStepStart?.(event);
    // Set when a hook stops the workflow at this step: the step fails, and no action runs
    let halt = "";
    let failedCriterion = "";
    // What the step found, when a success criterion failed: "HTTP 503", "'placed'"
    let got = "";
    // What failed the step: "request" (not sent, or no response), "criteria", "check" (a
    // checkResponse check), "hook" (one stopped the workflow), "workflow" (the one it called) or
    // "reference" (a $workflows value of a workflow that has not run)
    let failedBy = "";
    let stepCtx;
    let checks = [];

    const notRun = workflowsNotRun(step, workflowsCtx);
    if (notRun.length) {
      halt = \`workflow \${notRun.join(", ")} has not run, and this step reads $workflows.\${notRun[0]}: run it first\`;
      failedCriterion = halt;
      failedBy = "reference";
      stepCtx = { ...ctx };
    } else if (step.workflow) {
      // A step that calls another workflow: its parameters are that workflow's inputs
      const called = await runWorkflow(runtime, { workflow: step.workflow }, stepArgs, {
        ...hooks,
        workflows: workflowsCtx,
        authCache,
        depth: depth + 1,
        calledFrom: { workflowId: workflow.workflowId, stepId: step.stepId },
      });
      stepCtx = { ...ctx, outputs: called.isError ? undefined : called.structuredContent };
      if (called.isError) {
        const failed = called.failure || {};
        failedCriterion =
          failed.kind === "step"
            ? \`called workflow \${step.workflow} failed at step \${failed.stepId}: \${failed.reason}\`
            : \`called workflow \${step.workflow} could not run: \${called.content[0].text.split("\\n")[0]}\`;
        failedBy = "workflow";
        // A hook, the step limit or the run's signal stopped it: that stops this workflow too,
        // without its failure actions (a retry would only call it again)
        if (failed.halted) halt = failedCriterion;
      }
    } else {
      const headers = hooks.requestHeaders?.({ ...event, operation: step.operation });
      const extra = headers ? { headers } : {};
      // x-operation: the URL with its expressions filled in (an earlier step's output, say)
      if (step.operation.url) {
        const url = resolveValue(step.operation.url, ctx);
        extra.url = url === undefined || url === null ? "" : serialize(url);
      }
      // x-security: the step's credentials, their values filled in for this request
      if (step.security?.length) {
        extra.security = step.security.map((e) => ({
          scheme: e.scheme,
          values: resolveValue(e.values, ctx),
        }));
      }
      if (hooks.beforeRequest) {
        extra.beforeSend = async (request) => {
          try {
            const go = await hooks.beforeRequest({
              ...event,
              operation: step.operation,
              inputs: copy(inputs),
              request,
            });
            if (go === false) halt = "stopped by beforeRequest";
          } catch (err) {
            halt = hookError("beforeRequest", err);
          }
          return halt ? false : undefined;
        };
      }
      // authenticate: not for a step whose workflow sets its own credentials (x-security)
      const useAuth = hooks.authenticate && step.operation.source && !step.security?.length;
      let sent;
      try {
        if (useAuth) extra.credentials = await authenticate(step.operation, "start");
      } catch (err) {
        halt = hookError("authenticate", err);
      }
      if (!halt) {
        sent = await runtime.execute(step.operation, stepArgs, extra);
        // A 401 with credentials from authenticate: ask again, and send once more
        const renew = useAuth && Object.keys(extra.credentials || {});
        if (!halt && sent.response?.status === 401 && renew?.length) {
          try {
            const fresh = await authenticate(step.operation, "unauthorized", renew);
            extra.credentials = { ...extra.credentials, ...fresh };
            sent = await runtime.execute(step.operation, stepArgs, extra);
          } catch (err) {
            halt = hookError("authenticate", err);
          }
        }
      }
      stepCtx = {
        ...ctx,
        request: sent?.request && {
          url: sent.request.url,
          method: sent.request.method,
          headers: sent.request.headers,
          body: stepArgs.body,
        },
        response: sent?.response && {
          status: sent.response.status,
          headers: sent.headers,
          body: sent.data === undefined ? sent.text : sent.data,
        },
      };
      if (halt) failedBy = "hook";
      else if (sent?.error) failedBy = "request";
      failedCriterion =
        halt ||
        (sent?.missingPathParams
          ? missingParameters(sent.missingPathParams, step, ctx)
          : sent?.error
            ? sent.error.content[0].text
            : "");
      // Without criteria of its own, a step succeeds on a 2xx response
      if (!failedCriterion && !(step.successCriteria || []).length && !sent.response.ok) {
        failedCriterion = "a 2xx status (the step has no success criteria)";
        got = \`HTTP \${sent.response.status}\`;
        failedBy = "criteria";
      }
    }
    if (!failedCriterion) {
      for (const c of step.successCriteria || []) {
        let ok;
        try {
          ok = evaluateCriterion(c, stepCtx);
        } catch (err) {
          ok = false;
          failedCriterion = err.message;
        }
        if (!ok) {
          if (!failedCriterion) {
            failedCriterion = c.condition;
            got = describeFound(c, stepCtx);
          }
          failedBy = "criteria";
          break;
        }
      }
    }
    if (hooks.checkResponse && stepCtx.response && !halt) {
      try {
        checks =
          (await hooks.checkResponse({
            ...event,
            operation: step.operation,
            request: copy(stepCtx.request),
            response: copy(stepCtx.response),
          })) || [];
      } catch (err) {
        halt = hookError("checkResponse", err);
        failedCriterion = halt;
        failedBy = "hook";
      }
      const blocking = checks.find((c) => !c.passed && c.severity === "error");
      if (blocking && !failedCriterion) {
        failedCriterion = blocking.message || blocking.check;
        failedBy = "check";
      }
    }
    let outcome = failedCriterion ? "failure" : "success";
    let outputs;
    if (outcome === "success") {
      outputs = {};
      for (const [name, expr] of Object.entries(step.outputs || {})) {
        outputs[name] = resolveValue(expr, stepCtx);
      }
    }
    if (hooks.afterResponse && stepCtx.response) {
      try {
        await hooks.afterResponse({
          ...event,
          operation: step.operation,
          inputs: copy(inputs),
          request: copy(stepCtx.request),
          response: copy(stepCtx.response),
          outcome,
          failedCriterion: failedCriterion || undefined,
          outputs: copy(outputs),
          checks: copy(checks),
        });
      } catch (err) {
        halt = hookError("afterResponse", err);
        failedCriterion = halt;
        failedBy = "hook";
        outcome = "failure";
        outputs = undefined;
      }
    }
    if (outcome === "success") stepsCtx[step.stepId] = { outputs };
    const candidates = outcome === "success" ? step.onSuccess : step.onFailure;
    const action = halt
      ? undefined
      : (candidates || []).find((a) => evaluateAll(a.criteria, stepCtx));
    hooks.onStep?.({
      ...event,
      ...(step.workflow && { workflow: step.workflow }),
      outcome,
      request: stepCtx.request,
      response: stepCtx.response,
      outputs,
      failedCriterion: failedCriterion || undefined,
      ...(failedCriterion && { failedBy }),
      ...(got && failedCriterion && !halt && { got }),
      action: action ? { type: action.type, name: action.name, stepId: action.stepId } : null,
      checks,
    });

    const failure = (why, halted = false) =>
      errorResult(
        \`Workflow \${workflow.workflowId} failed at step \${step.stepId}: \${why}\` +
          (stepCtx.response
            ? \`\\nHTTP \${stepCtx.response.status}\\n\${serialize(stepCtx.response.body)}\`
            : ""),
        { kind: "step", stepId: step.stepId, reason: why, failedBy, ...(halted && { halted }) },
      );
    if (halt) return failure(halt, true);
    if (outcome === "success") {
      if (!action) index++;
      else if (action.type === "end") break;
      else if (action.type === "goto") index = goto(action);
      else index++;
      continue;
    }
    const why = describeFailure(failedCriterion, got);
    if (!action || action.type === "end") return failure(why);
    if (action.type === "goto") {
      index = goto(action);
      continue;
    }
    // retry
    const target = action.stepId ? indexOf(action.stepId) : index;
    const key = \`\${step.stepId}:\${action.name}\`;
    const tried = (attempts.get(key) || 0) + 1;
    attempts.set(key, tried);
    if (tried > (action.retryLimit ?? 1)) {
      return failure(\`\${why} (after \${action.retryLimit ?? 1} retries)\`);
    }
    if (action.retryAfter) {
      const wait = sleep(action.retryAfter * 1000);
      await (stopped ? Promise.race([wait, stopped]) : wait);
    }
    index = target;
  }

  const outputs = {};
  for (const [name, expr] of Object.entries(workflow.outputs || {})) {
    outputs[name] = resolveValue(expr, { inputs, steps: stepsCtx, workflows: workflowsCtx });
  }
  workflowsCtx[workflow.workflowId] = { inputs, outputs };
  return {
    content: [{ type: "text", text: JSON.stringify(outputs, null, 2) }],
    structuredContent: outputs,
  };
}

/** createMcpRuntime() with workflow support plugged in; \`options.sleep\` waits between retries. */
export function createMcpWorkflowRuntime(manifest, options = {}) {
  return createMcpRuntime(manifest, {
    ...options,
    runWorkflow: (runtime, tool, args, hooks) =>
      runWorkflow(runtime, tool, args, { sleep: options.sleep, ...hooks }),
  });
}
`,Q=Symbol("NOT_RESOLVED");function de(e,t){return{tagName:e,nodeKind:"scalar",implicit:t.implicit??!1,matchByTagPrefix:t.matchByTagPrefix??!1,implicitFirstChars:t.implicitFirstChars??null,resolve:t.resolve,checkPattern:t.checkPattern??(r=>t.resolve(r,!1,e)!==Q),identify:t.identify,represent:t.represent??(r=>String(r)),representTagName:t.representTagName??(()=>e)}}function Rr(e,t){let r=t.finalize===void 0;return{tagName:e,nodeKind:"sequence",implicit:!1,matchByTagPrefix:t.matchByTagPrefix??!1,create:t.create,addItem:t.addItem,finalize:t.finalize??(n=>n),carrierIsResult:r,identify:t.identify,represent:t.represent??(n=>n),representTagName:t.representTagName??(()=>e)}}function Dt(e,t){let r=t.finalize===void 0;return{tagName:e,nodeKind:"mapping",implicit:!1,matchByTagPrefix:t.matchByTagPrefix??!1,create:t.create,addPair:t.addPair,has:t.has,keys:t.keys,get:t.get,finalize:t.finalize??(n=>n),carrierIsResult:r,identify:t.identify,represent:t.represent??(n=>n),representTagName:t.representTagName??(()=>e)}}var wo=de("tag:yaml.org,2002:str",{resolve:e=>e,identify:e=>typeof e=="string"}),Za=["","~","null","Null","NULL"],Ga=de("tag:yaml.org,2002:null",{implicit:!0,implicitFirstChars:["","~","n","N"],resolve:e=>Za.indexOf(e)===-1?Q:null,identify:e=>e===null,represent:()=>"null"}),Qa=de("tag:yaml.org,2002:null",{implicit:!0,implicitFirstChars:["n"],resolve:(e,t)=>e==="null"||t&&e===""?null:Q,identify:e=>e===null,represent:()=>"null"}),Ya=["","~","null","Null","NULL"],Xa=de("tag:yaml.org,2002:null",{implicit:!0,implicitFirstChars:["","~","n","N"],resolve:e=>Ya.indexOf(e)===-1?Q:null,identify:e=>e===null,represent:()=>"null"}),el=["true","True","TRUE"],tl=["false","False","FALSE"],rl=de("tag:yaml.org,2002:bool",{implicit:!0,implicitFirstChars:["t","T","f","F"],resolve:e=>el.indexOf(e)!==-1||tl.indexOf(e)===-1&&Q,identify:e=>Object.prototype.toString.call(e)==="[object Boolean]",represent:e=>e?"true":"false"}),nl=["true"],ol=["false"],sl=de("tag:yaml.org,2002:bool",{implicit:!0,implicitFirstChars:["t","f"],resolve:e=>nl.indexOf(e)!==-1||ol.indexOf(e)===-1&&Q,identify:e=>Object.prototype.toString.call(e)==="[object Boolean]",represent:e=>e?"true":"false"}),il=["true","True","TRUE","y","Y","yes","Yes","YES","on","On","ON"],al=["false","False","FALSE","n","N","no","No","NO","off","Off","OFF"],ll=de("tag:yaml.org,2002:bool",{implicit:!0,implicitFirstChars:["y","Y","n","N","t","T","f","F","o","O"],resolve:e=>il.indexOf(e)!==-1||al.indexOf(e)===-1&&Q,identify:e=>Object.prototype.toString.call(e)==="[object Boolean]",represent:e=>e?"true":"false"}),cl=RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$"),ul=RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");function bo(e){return cl.test(e)}var vo=de("tag:yaml.org,2002:int",{implicit:!0,implicitFirstChars:["-","+",..."0123456789"],resolve:function(e,t){if(t){if(!ul.test(e))return Q}else if(!bo(e))return Q;let r=(function(n){let o=n,s=1;return(o[0]==="-"||o[0]==="+")&&(o[0]==="-"&&(s=-1),o=o.slice(1)),o.startsWith("0b")?s*parseInt(o.slice(2),2):o.startsWith("0o")?s*parseInt(o.slice(2),8):o.startsWith("0x")?s*parseInt(o.slice(2),16):s*parseInt(o,10)})(e);return Number.isFinite(r)?r:Q},checkPattern:bo,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf("e")<0,represent:e=>e.toString(10)}),pl=RegExp("^-?(?:0|[1-9][0-9]*)$"),dl=RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");function ko(e){return pl.test(e)}var fl=de("tag:yaml.org,2002:int",{implicit:!0,implicitFirstChars:["-",..."0123456789"],resolve:function(e,t){if(t){if(!dl.test(e))return Q}else if(!ko(e))return Q;let r=(function(n){let o=n,s=1;return(o[0]==="-"||o[0]==="+")&&(o[0]==="-"&&(s=-1),o=o.slice(1)),o.startsWith("0b")?s*parseInt(o.slice(2),2):o.startsWith("0o")?s*parseInt(o.slice(2),8):o.startsWith("0x")?s*parseInt(o.slice(2),16):s*parseInt(o,10)})(e);return Number.isFinite(r)?r:Q},checkPattern:ko,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf("e")<0,represent:e=>e.toString(10)}),hl=RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");function $o(e){return hl.test(e)}var jr=de("tag:yaml.org,2002:int",{implicit:!0,implicitFirstChars:["-","+",..."0123456789"],resolve:function(e){if(!$o(e))return Q;let t=(function(r){let n=r.replace(/_/g,""),o=1;if((n[0]==="-"||n[0]==="+")&&(n[0]==="-"&&(o=-1),n=n.slice(1)),n.startsWith("0b"))return o*parseInt(n.slice(2),2);if(n.startsWith("0x"))return o*parseInt(n.slice(2),16);if(n.includes(":")){let s=0;for(let i of n.split(":"))s=s*60+Number(i);return o*s}return n!=="0"&&n[0]==="0"?o*parseInt(n,8):o*parseInt(n,10)})(e);return Number.isFinite(t)?t:Q},checkPattern:$o,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf("e")<0,represent:e=>e.toString(10)}),ml=RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"),gl=RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");function xo(e){return ml.test(e)}var So=de("tag:yaml.org,2002:float",{implicit:!0,implicitFirstChars:["-","+",".",..."0123456789"],resolve:function(e){if(!xo(e))return Q;let t=e.toLowerCase(),r=t[0]==="-"?-1:1;if("+-".includes(t[0])&&(t=t.slice(1)),t===".inf")return r===1?1/0:-1/0;if(t===".nan")return NaN;let n=r*parseFloat(t);return Number.isFinite(n)||gl.test(e)?n:Q},checkPattern:xo,identify:e=>typeof e=="number"&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf("e")>=0),represent:function(e){if(isNaN(e))return".nan";if(e===1/0)return".inf";if(e===-1/0)return"-.inf";if(Object.is(e,-0))return"-0.0";let t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace("e",".e"):t}}),yl=RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$"),wl=RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");function Ao(e){return yl.test(e)}var bl=de("tag:yaml.org,2002:float",{implicit:!0,implicitFirstChars:["-",..."0123456789"],resolve:function(e,t){if(t){if(!wl.test(e))return Q;let n=e.toLowerCase(),o=n[0]==="-"?-1:1;if("+-".includes(n[0])&&(n=n.slice(1)),n===".inf")return o===1?1/0:-1/0;if(n===".nan")return NaN;let s=o*parseFloat(n);return Number.isFinite(s)?s:Q}if(!Ao(e))return Q;let r=Number(e);return Number.isFinite(r)?r:Q},checkPattern:Ao,identify:e=>typeof e=="number"&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf("e")>=0),represent:function(e){if(isNaN(e))return".nan";if(e===1/0)return".inf";if(e===-1/0)return"-.inf";if(Object.is(e,-0))return"-0.0";let t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace("e",".e"):t}}),vl=RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"),kl=RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");function Io(e){return vl.test(e)}var Tr=de("tag:yaml.org,2002:float",{implicit:!0,implicitFirstChars:["-","+",".",..."0123456789"],resolve:function(e){if(!Io(e))return Q;let t=e.toLowerCase().replace(/_/g,""),r=t[0]==="-"?-1:1;if("+-".includes(t[0])&&(t=t.slice(1)),t===".inf")return r===1?1/0:-1/0;if(t===".nan")return NaN;let n=0;if(t.includes(":")){for(let o of t.split(":"))n=n*60+Number(o);n*=r}else n=r*parseFloat(t);return Number.isFinite(n)||kl.test(e)?n:Q},checkPattern:Io,identify:e=>typeof e=="number"&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf("e")>=0),represent:function(e){if(isNaN(e))return".nan";if(e===1/0)return".inf";if(e===-1/0)return"-.inf";if(Object.is(e,-0))return"-0.0";let t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace("e",".e"):t}}),Co=de("tag:yaml.org,2002:merge",{implicit:!0,implicitFirstChars:["<"],resolve:(e,t)=>e==="<<"||t&&e===""?"<<":Q,identify:()=>!1}),$l=/^[A-Za-z0-9+/]*={0,2}$/,xl=de("tag:yaml.org,2002:binary",{resolve:function(e){let t=e.replace(/\s/g,"");if(t.length%4!=0||!$l.test(t))return Q;let r=atob(t),n=new Uint8Array(r.length);for(let o=0;o<r.length;o++)n[o]=r.charCodeAt(o);return n},identify:e=>Object.prototype.toString.call(e)==="[object Uint8Array]",represent:function(e){let t="";for(let r=0;r<e.length;r++)t+=String.fromCharCode(e[r]);return btoa(t)}}),Eo=RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"),Oo=RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");function Ro(e,t,r,n=0,o=0,s=0,i=0){let a=new Date(Date.UTC(e,t,r,n,o,s,i));return a.setUTCFullYear(e,t,r),a}var Sl=de("tag:yaml.org,2002:timestamp",{implicit:!0,implicitFirstChars:[..."0123456789"],resolve:function(e){let t=Eo.exec(e);if(t===null&&(t=Oo.exec(e)),t===null)return Q;let r=+t[1],n=t[2]-1,o=+t[3];if(!t[4]){let c=Ro(r,n,o);return c.getUTCFullYear()!==r||c.getUTCMonth()!==n||c.getUTCDate()!==o?Q:c}let s=+t[4],i=+t[5],a=+t[6],l=0;if(s>23||i>59||a>59)return Q;if(t[7]){let c=t[7].slice(0,3);for(;c.length<3;)c+="0";l=+c}let p=Ro(r,n,o,s,i,a,l);if(p.getUTCFullYear()!==r||p.getUTCMonth()!==n||p.getUTCDate()!==o)return Q;if(t[9]){let c=+t[10],u=+(t[11]||0);if(c>23||u>59)return Q;let d=(c*60+u)*6e4;p.setTime(p.getTime()-(t[9]==="-"?-d:d))}return p},checkPattern:function(e){return Eo.test(e)||Oo.test(e)},identify:e=>{if(!(e instanceof Date))return!1;let t=e.getUTCFullYear();return t>=0&&t<=9999},represent:e=>e.toISOString()}),jo=Rr("tag:yaml.org,2002:seq",{create:()=>[],addItem:(e,t)=>{e.push(t)},identify:Array.isArray});function Ht(e){if(typeof e!="object"||!e||Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype}function To(e,t){let r={};for(let n of t)e[n]!==void 0&&(r[n]=e[n]);return r}var Al=Rr("tag:yaml.org,2002:omap",{create:()=>({list:[],seen:new Set}),addItem:(e,t)=>{let r;if(t instanceof Map){if(t.size!==1)return"cannot resolve an ordered map item";r=t.keys().next().value}else if(Ht(t)){let n=Object.keys(t);if(n.length!==1)return"cannot resolve an ordered map item";r=n[0]}else return"cannot resolve an ordered map item";return e.seen.has(r)?"duplicate key in ordered map":(e.seen.add(r),e.list.push(t),"")},finalize:e=>e.list,identify:()=>!1}),Il=Rr("tag:yaml.org,2002:pairs",{create:()=>[],addItem:(e,t)=>{if(t instanceof Map)return t.size===1?(e.push(t.entries().next().value),""):"cannot resolve a pairs item";if(Object.prototype.toString.call(t)!=="[object Object]")return"cannot resolve a pairs item";let r=Object.keys(t);return r.length===1?(e.push([r[0],t[r[0]]]),""):"cannot resolve a pairs item"},identify:()=>!1}),_o=Dt("tag:yaml.org,2002:map",{create:()=>({}),identify:Ht,represent:e=>{let t=new Map;for(let r of Object.keys(e))t.set(r,e[r]);return t},addPair:(e,t,r)=>{if(typeof t=="object"&&t)return"object-based map does not support complex keys";let n=String(t);return n==="__proto__"?Object.defineProperty(e,n,{value:r,enumerable:!0,configurable:!0,writable:!0}):e[n]=r,""},has:(e,t)=>typeof t=="object"&&t?!1:Object.prototype.hasOwnProperty.call(e,String(t)),keys:e=>Object.keys(e),get:(e,t)=>{let r=String(t);return Object.prototype.hasOwnProperty.call(e,r)?e[r]:null}}),Cl=Dt("tag:yaml.org,2002:set",{create:()=>new Set,identify:e=>e instanceof Set,represent:e=>{let t=new Map;for(let r of e)t.set(r,null);return t},addPair:(e,t,r)=>r===null?(e.add(t),""):"cannot resolve a set item",has:(e,t)=>e.has(t),keys:e=>e.keys(),get:()=>null}),Wt=class Oi{tags;implicitScalarTags;implicitScalarByFirstChar;implicitScalarAnyFirstChar;defaultScalarTag;defaultSequenceTag;defaultMappingTag;exact;prefix;constructor(t){let r=(function(c){let u=[];for(let d of c){let g=u.length;for(let h=0;h<u.length;h++){let y=u[h];if(y.nodeKind===d.nodeKind&&y.tagName===d.tagName&&y.matchByTagPrefix===d.matchByTagPrefix){g=h;break}}u[g]=d}return u})(t),n=[],o={scalar:Object.create(null),sequence:Object.create(null),mapping:Object.create(null)},s={scalar:[],sequence:[],mapping:[]};for(let c of r){if(c.nodeKind==="scalar"&&c.implicit){if(c.matchByTagPrefix)throw Error("Implicit scalar tags cannot match by tag prefix");n.push(c)}switch(c.nodeKind){case"scalar":c.matchByTagPrefix?s.scalar.push(c):o.scalar[c.tagName]=c;break;case"sequence":c.matchByTagPrefix?s.sequence.push(c):o.sequence[c.tagName]=c;break;case"mapping":c.matchByTagPrefix?s.mapping.push(c):o.mapping[c.tagName]=c}}let i=n.filter(c=>c.implicitFirstChars===null),a=new Set;for(let c of n)if(c.implicitFirstChars!==null)for(let u of c.implicitFirstChars)a.add(u);let l=new Map;for(let c of a)l.set(c,n.filter(u=>u.implicitFirstChars===null||u.implicitFirstChars.indexOf(c)!==-1));let p=o.scalar["tag:yaml.org,2002:str"];if(!p)throw Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");this.tags=r,this.implicitScalarTags=n,this.implicitScalarByFirstChar=l,this.implicitScalarAnyFirstChar=i,this.defaultScalarTag=p,this.defaultSequenceTag=o.sequence["tag:yaml.org,2002:seq"],this.defaultMappingTag=o.mapping["tag:yaml.org,2002:map"],this.exact=o,this.prefix=s}lookupScalarTag(t){let r=this.exact.scalar[t];if(r)return r;for(let n of this.prefix.scalar)if(t.startsWith(n.tagName))return n}lookupSequenceTag(t){let r=this.exact.sequence[t];if(r)return r;for(let n of this.prefix.sequence)if(t.startsWith(n.tagName))return n}lookupMappingTag(t){let r=this.exact.mapping[t];if(r)return r;for(let n of this.prefix.mapping)if(t.startsWith(n.tagName))return n}resolveImplicitScalarTag(t){let r=this.implicitScalarByFirstChar.get(t.charAt(0))??this.implicitScalarAnyFirstChar;for(let o of r){let s=o.resolve(t,!1,o.tagName);if(s!==Q)return{value:s,tag:o}}let n=this.defaultScalarTag;return{value:n.resolve(t,!1,n.tagName),tag:n}}checkImplicitScalarTag(t){let r=this.implicitScalarByFirstChar.get(t.charAt(0))??this.implicitScalarAnyFirstChar;for(let n of r)if(n.checkPattern(t))return n;return this.defaultScalarTag}withTags(...t){let r=[];for(let n of t)r=r.concat(n);return new Oi([...this.tags,...r])}},_r=new Wt([wo,jo,_o]);new Wt([..._r.tags,Qa,sl,fl,bl]);var zo=new Wt([..._r.tags,Ga,rl,vo,So]);new Wt([..._r.tags,Xa,ll,jr,Tr,Sl,Co,xl,Al,Il,Cl]).withTags({...jr,checkPattern:e=>jr.checkPattern(e)||vo.checkPattern(e)},{...Tr,checkPattern:e=>Tr.checkPattern(e)||So.checkPattern(e)}),Dt("tag:yaml.org,2002:map",{create:()=>new Map,addPair:(e,t,r)=>(e.set(t,r),""),has:(e,t)=>e.has(t),keys:e=>e.keys(),get:(e,t)=>e.get(t),identify:e=>e instanceof Map||Ht(e),represent:e=>{if(e instanceof Map)return e;let t=new Map;for(let r of Object.keys(e))t.set(r,e[r]);return t}});var El=20,Po=256;function Uo(e){if(Array.isArray(e)){let t="";for(let r=0;r<e.length;r++){if(r===El||t.length===Po)return t+"...";let n=e[r];if(Array.isArray(n))return null;r>0&&(t+=",");let o=Po-t.length;if(n==null)n="";else if(typeof n=="object"){let i=Object.prototype.toString.call(n);i==="[object Object]"?n="[object Object]":i==="[object Uint8Array]"&&(n="[Binary]")}let s=String(n);if(s.length>o)return t+s.slice(0,o)+"...";t+=s}return t}if(typeof e=="object"&&e){let t=Object.prototype.toString.call(e);if(t==="[object Object]")return"[object Object]";if(t==="[object Uint8Array]")return null}return String(e)}Dt("tag:yaml.org,2002:map",{create:()=>({}),identify:Ht,represent:e=>{let t=new Map;for(let r of Object.keys(e))t.set(r,e[r]);return t},addPair:(e,t,r)=>{let n=Uo(t);return n===null?Array.isArray(t)?"nested arrays are not supported inside keys":"binary keys are not supported":(n==="__proto__"?Object.defineProperty(e,n,{value:r,enumerable:!0,configurable:!0,writable:!0}):e[n]=r,"")},has:(e,t)=>{let r=Uo(t);return r!==null&&Object.prototype.hasOwnProperty.call(e,r)},keys:e=>Object.keys(e),get:(e,t)=>{let r=String(t);return Object.prototype.hasOwnProperty.call(e,r)?e[r]:null}});var Ol={maxLength:79,indent:1,linesBefore:3,linesAfter:2};function zr(e,t,r,n,o){let s="",i="",a=Math.floor(o/2)-1;return n-t>a&&(s=" ... ",t=n-a+s.length),r-n>a&&(i=" ...",r=n+a-i.length),{str:s+e.slice(t,r).replace(/\t/g,"\u2192")+i,pos:n-t+s.length}}function Pr(e,t){return" ".repeat(Math.max(t-e.length,0))+e}function Mo(e,t){let r="";return e.mark?(e.mark.name&&(r+=`in "${e.mark.name}" `),r+=`(${e.mark.line+1}:${e.mark.column+1})`,!t&&e.mark.snippet&&(r+=`

${e.mark.snippet}`),`${e.reason} ${r}`):e.reason}var He=class Ri extends Error{reason;mark;constructor(t,r){super(),this.name="YAMLException",this.reason=t,this.mark=r,this.message=Mo(this,!1),Error.captureStackTrace&&Error.captureStackTrace(this,this.constructor)}toString(t){return`${this.name}: ${Mo(this,t)}`}static throwAt(t,r,n,o=""){let s=0,i=0;for(let l=0;l<r;l++){let p=t.charCodeAt(l);p===10?(s++,i=l+1):p===13&&(s++,t.charCodeAt(l+1)===10&&l++,i=l+1)}let a={name:o,buffer:t,position:r,line:s,column:r-i};throw a.snippet=(function(l,p){if(!l.buffer)return null;let c={...Ol},u=/\r?\n|\r|\0/g,d=[0],g=[],h,y=-1;for(;h=u.exec(l.buffer);)g.push(h.index),d.push(h.index+h[0].length),l.position<=h.index&&y<0&&(y=d.length-2);y<0&&(y=d.length-1);let m="",f=Math.min(l.line+c.linesAfter,g.length).toString().length,b=c.maxLength-(c.indent+f+3);for(let x=1;x<=c.linesBefore&&!(y-x<0);x++){let S=zr(l.buffer,d[y-x],g[y-x],l.position-(d[y]-d[y-x]),b);m=`${" ".repeat(c.indent)}${Pr((l.line-x+1).toString(),f)} | ${S.str}
${m}`}let $=zr(l.buffer,d[y],g[y],l.position,b);m+=`${" ".repeat(c.indent)}${Pr((l.line+1).toString(),f)} | ${$.str}
`,m+=`${"-".repeat(c.indent+f+3+$.pos)}^
`;for(let x=1;x<=c.linesAfter&&!(y+x>=g.length);x++){let S=zr(l.buffer,d[y+x],g[y+x],l.position-(d[y]-d[y+x]),b);m+=`${" ".repeat(c.indent)}${Pr((l.line+x+1).toString(),f)} | ${S.str}
`}return m.replace(/\n$/,"")})(a),new Ri(n,a)}},ie={DOCUMENT:1,SEQUENCE:2,MAPPING:3,SCALAR:4,ALIAS:5,POP:6},V={PLAIN:1,SINGLE_QUOTED:2,DOUBLE_QUOTED:3,LITERAL_BLOCK:4,FOLDED_BLOCK:5},Ue={BLOCK:1,FLOW:2},we={CLIP:1,STRIP:2,KEEP:3},Rl=-1;function Lo(e){switch(e){case 48:return"\0";case 97:return"\x07";case 98:return"\b";case 116:case 9:return"	";case 110:return`
`;case 118:return"\v";case 102:return"\f";case 114:return"\r";case 101:return"\x1B";case 32:return" ";case 34:return'"';case 47:return"/";case 92:return"\\";case 78:return"\x85";case 95:return"\xA0";case 76:return"\u2028";case 80:return"\u2029";default:return""}}var No=Array(256),qo=Array(256);for(let e=0;e<256;e++)No[e]=+!!Lo(e),qo[e]=Lo(e);function jl(e){return e<=65535?String.fromCharCode(e):String.fromCharCode((e-65536>>10)+55296,(e-65536&1023)+56320)}function Tl(e){return e>=48&&e<=57?e-48:(e|32)-87}function _l(e){return e===120?2:e===117?4:8}function Kt(e,t,r){let n=0;for(;t<r;){let o=e.charCodeAt(t);if(o===10)n++,t++;else if(o===13)n++,t++,e.charCodeAt(t)===10&&t++;else if(o===32||o===9)t++;else break}return{position:t,breaks:n}}function Ur(e){return e===1?" ":`
`.repeat(e-1)}function zl(e,t,r){let n="",o=t,s=t,i=t;for(;o<r;){let a=e.charCodeAt(o);if(a===10||a===13){n+=e.slice(s,i);let l=Kt(e,o,r);n+=Ur(l.breaks),o=s=i=l.position}else o++,a!==32&&a!==9&&(i=o)}return n+e.slice(s,i)}function Pl(e,t,r){let n="",o=t,s=t,i=t;for(;o<r;){let a=e.charCodeAt(o);if(a===39)n+=e.slice(s,o)+"'",o+=2,s=i=o;else if(a===10||a===13){n+=e.slice(s,i);let l=Kt(e,o,r);n+=Ur(l.breaks),o=s=i=l.position}else o++,a!==32&&a!==9&&(i=o)}return n+e.slice(s,r)}function Ul(e,t,r){let n="",o=t,s=t,i=t;for(;o<r;){let a=e.charCodeAt(o);if(a===92){n+=e.slice(s,o),o++;let l=e.charCodeAt(o);if(l===10||l===13){let p=Kt(e,o,r);n+=`
`.repeat(p.breaks-1),o=p.position}else if(l<256&&No[l])n+=qo[l],o++;else{let p=_l(l),c=0;for(;p>0;p--){o++;let u=Tl(e.charCodeAt(o));c=(c<<4)+u}n+=jl(c),o++}s=i=o}else if(a===10||a===13){n+=e.slice(s,i);let l=Kt(e,o,r);n+=Ur(l.breaks),o=s=i=l.position}else o++,a!==32&&a!==9&&(i=o)}return n+e.slice(s,r)}function Fo(e,t,r,n,o,s){let i=n<0?0:n,a=e.slice(t,r).replace(/\r\n?/g,`
`),l=a===""?[]:(a.endsWith(`
`)?a.slice(0,-1):a).split(`
`),p="",c=!1,u=0,d=!1;for(let g of l){let h=0;for(;h<i&&g.charCodeAt(h)===32;)h++;if(n<0||h>=g.length){u++;continue}let y=g.slice(i),m=y.charCodeAt(0);s?m===32||m===9?(d=!0,p+=`
`.repeat(c?1+u:u)):d?(d=!1,p+=`
`.repeat(u+1)):u===0?c&&(p+=" "):p+=`
`.repeat(u):p+=`
`.repeat(c?1+u:u),p+=y,c=!0,u=0}return o===we.KEEP?p+=`
`.repeat(c?1+u:u):o!==we.STRIP&&c&&(p+=`
`),p}var Ml=Object.assign(Object.create(null),{"!":"!","!!":"tag:yaml.org,2002:"});function Mr(e){let t="",r=0;for(;r<e.length;){if(e.charCodeAt(r)!==37){t+=e[r++];continue}let n=parseInt(e.slice(r+1,r+3),16);if(r+=3,n>=192){let o=n<224?1:n<240?2:3;for(n&=(1<<6-o)-1;o-- >0;)n=n<<6|parseInt(e.slice(r+1,r+3),16)&63,r+=3}n<65536?t+=String.fromCharCode(n):(n-=65536,t+=String.fromCharCode(55296|n>>10,56320|n&1023))}return t}function Bo(e,t){if(e.startsWith("!<")&&e.endsWith(">"))return Mr(e.slice(2,-1));let r=e.indexOf("!",1),n=r===-1?"!":e.slice(0,r+1);return Mr(t?.[n]??Ml[n]??n)+Mr(e.slice(n.length))}var tt=-1,Ll="tag:yaml.org,2002:merge",Lr={filename:"",schema:zo,json:!1,maxTotalMergeKeys:1e4,maxAliases:-1};function Nl(e){return"tagStart"in e&&e.tagStart!==tt?e.tagStart:"anchorStart"in e&&e.anchorStart!==tt?e.anchorStart:"valueStart"in e&&e.valueStart!==tt?e.valueStart:"start"in e?e.start:0}function pe(e,t){He.throwAt(e.source,e.position,t,e.filename)}function Do(e,t,r,n){try{return r.finalize(n)}catch(o){if(o instanceof He)throw o;He.throwAt(e.source,t,o instanceof Error?o.message:String(o),e.filename)}}function ql(e,t){let r=(function(s,i){if(i.valueStart===Rl)return"";let{valueStart:a,valueEnd:l}=i;if(i.fast)return s.slice(a,l);switch(i.style){case V.SINGLE_QUOTED:return Pl(s,a,l);case V.DOUBLE_QUOTED:return Ul(s,a,l);case V.LITERAL_BLOCK:return Fo(s,a,l,i.indent,i.chomping,!1);case V.FOLDED_BLOCK:return Fo(s,a,l,i.indent,i.chomping,!0);default:return zl(s,a,l)}})(e.source,t),n=t.tagStart===tt?"":e.source.slice(t.tagStart,t.tagEnd),o=e.schema.defaultScalarTag;if(n!==""){if(n==="!")return{value:r,tag:o};let s=Bo(n,e.tagHandlers),i=e.schema.lookupScalarTag(s);if(i){let l=i.resolve(r,!0,s);return l===Q&&pe(e,`cannot resolve a node with !<${s}> explicit tag`),{value:l,tag:i}}let a=e.schema.lookupMappingTag(s)??e.schema.lookupSequenceTag(s);if(a){r!==""&&pe(e,`cannot resolve a node with !<${s}> explicit tag`);let l=a.create(s);return{value:a.carrierIsResult?l:Do(e,e.position,a,l),tag:a}}pe(e,`unknown scalar tag !<${s}>`)}return t.style===V.PLAIN?e.schema.resolveImplicitScalarTag(r):{value:o.resolve(r,!1,o.tagName),tag:o}}function Ho(e,t,r){let n=t.tagStart===tt?"":e.source.slice(t.tagStart,t.tagEnd);return n===""||n==="!"?r:Bo(n,e.tagHandlers)}function Wo(e){return e.nodeKind==="mapping"}function Ko(e){e.totalMergeKeys++,e.maxTotalMergeKeys!==-1&&e.totalMergeKeys>e.maxTotalMergeKeys&&pe(e,`merge keys exceeded maxTotalMergeKeys (${e.maxTotalMergeKeys})`)}function Vo(e,t,r,n){Ko(e);for(let o of n.keys(r)){if(Ko(e),t.tag.has(t.value,o))continue;let s=t.tag.addPair(t.value,o,n.get(r,o));s&&pe(e,s),t.overridable??=new Set,t.overridable.add(o)}}function Nr(e,t,r){let n=e.frames[e.frames.length-1];if(n.kind==="document")n.value=t,n.hasValue=!0;else if(n.kind==="sequence"){Wo(r)&&e.nodeTags.set(t,r);let o=n.tag.addItem(n.value,t,n.index++);o&&pe(e,o)}else if(n.hasKey){let o=n.key;n.key=void 0,n.hasKey=!1,(function(s,i,a,l,p){if(s.position=i.keyPosition,i.keyIsMerge){if(s.position=i.keyPosition,Wo(p))Vo(s,i,l,p);else if(p.nodeKind==="sequence"&&Array.isArray(l)){l.length>100&&pe(s,"abnormal merge sequence size");for(let u of l){let d=s.nodeTags.get(u);d||pe(s,"cannot merge mappings; the provided source object is unacceptable"),Vo(s,i,u,d)}}else pe(s,"cannot merge mappings; the provided source object is unacceptable");return}!s.json&&i.tag.has(i.value,a)&&!i.overridable?.has(a)&&pe(s,"duplicated mapping key");let c=i.tag.addPair(i.value,a,l);c&&pe(s,c),i.overridable?.delete(a)})(e,n,o,t,r)}else n.key=t,n.keyPosition=e.position,n.hasKey=!0,n.keyIsMerge=r.tagName===Ll}function qr(e,t,r,n,o){if(t.anchorStart!==tt){let s={value:r,tag:n,isValueFinal:o};return e.anchors.set(e.source.slice(t.anchorStart,t.anchorEnd),s),s}return null}var Y=-1,Jo=Object.prototype.hasOwnProperty,rt=1,Zo=2,Go=3,Vt=4,Fl=/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/,Bl=/[,\[\]{}]/,Qo=/^(?:!|!!|![0-9A-Za-z-]+!)$/,Fr=String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`,Yo=String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`,Dl=RegExp(`^(?:${Fr})*$`),Hl=RegExp(`^(?:${Yo})+$`),Wl=RegExp(`^(?:!(?:${Fr})*|${Yo}(?:${Fr})*)$`),Br={filename:"",maxDepth:100};function Xo(e,t,r,n,o,s,i){e.events.push({type:ie.SEQUENCE,start:t,anchorStart:r,anchorEnd:n,tagStart:o,tagEnd:s,style:i})}function es(e,t,r,n,o,s,i){e.events.push({type:ie.MAPPING,start:t,anchorStart:r,anchorEnd:n,tagStart:o,tagEnd:s,style:i})}function ts(e,t){e.events.splice(t.eventsLength,0,{type:ie.MAPPING,start:t.position,anchorStart:Y,anchorEnd:Y,tagStart:Y,tagEnd:Y,style:Ue.FLOW})}function nt(e,t,r,n,o,s,i,a,l=we.CLIP,p=-1,c=!1){e.events.push({type:ie.SCALAR,valueStart:t,valueEnd:r,anchorStart:n,anchorEnd:o,tagStart:s,tagEnd:i,style:a,chomping:l,indent:p,fast:c})}function ot(e){e.events.push({type:ie.POP})}function ge(e){nt(e,Y,Y,Y,Y,Y,Y,V.PLAIN)}function rs(){return{anchorStart:Y,anchorEnd:Y,tagStart:Y,tagEnd:Y}}function st(e){return{position:e.position,line:e.line,lineStart:e.lineStart,lineIndent:e.lineIndent,firstTabInLine:e.firstTabInLine,eventsLength:e.events.length}}function it(e,t){e.position=t.position,e.line=t.line,e.lineStart=t.lineStart,e.lineIndent=t.lineIndent,e.firstTabInLine=t.firstTabInLine,e.events.length=t.eventsLength}function B(e,t){He.throwAt(e.input.slice(0,e.length),e.position,t,e.filename)}function ue(e){return e===10||e===13}function at(e){return e===9||e===32}function ke(e){return at(e)||ue(e)}function Oe(e){return e===0||ke(e)}function We(e){return e===44||e===91||e===93||e===123||e===125}function Kl(e){return e>=48&&e<=57?e-48:-1}function Vl(e){if(e>=48&&e<=57)return e-48;let t=e|32;return t>=97&&t<=102?t-97+10:-1}function Jl(e){return e===120?2:e===117?4:e===85?8:0}function Zl(e){return e===48||e===97||e===98||e===116||e===9||e===110||e===118||e===102||e===114||e===101||e===32||e===34||e===47||e===92||e===78||e===95||e===76||e===80}function Jt(e){e.input.charCodeAt(e.position)===10?e.position++:(e.position++,e.input.charCodeAt(e.position)===10&&e.position++),e.line++,e.lineStart=e.position,e.lineIndent=0,e.firstTabInLine=-1}function fe(e,t){let r=0,n=e.input.charCodeAt(e.position),o=e.position===e.lineStart||ke(e.input.charCodeAt(e.position-1));for(;n!==0;){for(;at(n);)o=!0,n===9&&e.firstTabInLine===-1&&(e.firstTabInLine=e.position),n=e.input.charCodeAt(++e.position);if(t&&o&&n===35)do n=e.input.charCodeAt(++e.position);while(!ue(n)&&n!==0);if(!ue(n))break;for(Jt(e),r++,o=!0,n=e.input.charCodeAt(e.position);n===32;)e.lineIndent++,n=e.input.charCodeAt(++e.position)}return r}function lt(e,t=e.position){let r=e.input.charCodeAt(t);if((r===45||r===46)&&r===e.input.charCodeAt(t+1)&&r===e.input.charCodeAt(t+2)){let n=e.input.charCodeAt(t+3);return n===0||ke(n)}return!1}function ns(e){e.position===e.lineStart&&e.input.charCodeAt(e.position)===65279&&(e.position++,e.lineStart=e.position)}function Dr(e){if(e.position!==e.lineStart)return!1;if(lt(e))return!0;if(e.input.charCodeAt(e.position)!==65279)return!1;let t=st(e);ns(e),fe(e,!0);let r=e.input.charCodeAt(e.position),n=e.position===e.lineStart&&(r===37||r===45&&lt(e));return it(e,t),n}function os(e){let t=e.input.charCodeAt(e.position);for(;t!==0&&!ue(t);)t=e.input.charCodeAt(++e.position)}function ss(e,t,r){let n=Fl.exec(e.input.slice(t,r));n!==null&&(e.position=t+n.index+n[0].length-1,B(e,"the stream contains non-printable characters"))}function Gl(e,t,r){if(e.input.charCodeAt(e.position)!==33)return!1;t.tagStart!==Y&&B(e,"duplication of a tag property");let n=e.position,o=!1,s=!1,i="!",a=e.input.charCodeAt(++e.position);a===60?(o=!0,a=e.input.charCodeAt(++e.position)):a===33&&(s=!0,i="!!",a=e.input.charCodeAt(++e.position));let l=e.position,p;if(o){for(;a!==0&&a!==62;)a=e.input.charCodeAt(++e.position);a!==62&&B(e,"unexpected end of the stream within a verbatim tag"),p=e.input.slice(l,e.position),e.position++}else{for(;a!==0&&!ke(a)&&!(r&&We(a));)a===33&&(s?B(e,"tag suffix cannot contain exclamation marks"):(i=e.input.slice(l-1,e.position+1),Qo.test(i)||B(e,"named tag handle cannot contain such characters"),s=!0,l=e.position+1)),a=e.input.charCodeAt(++e.position);p=e.input.slice(l,e.position),Bl.test(p)&&B(e,"tag suffix cannot contain flow indicator characters")}return p&&!(o?Dl.test(p):Hl.test(p))&&B(e,`tag name cannot contain such characters: ${p}`),!o&&i!=="!"&&i!=="!!"&&!Jo.call(e.tagHandlers,i)&&B(e,`undeclared tag handle "${i}"`),t.tagStart=n,t.tagEnd=e.position,!0}function Ql(e,t){if(e.input.charCodeAt(e.position)!==38)return!1;t.anchorStart!==Y&&B(e,"duplication of an anchor property"),e.position++;let r=e.position;for(;e.input.charCodeAt(e.position)!==0&&!ke(e.input.charCodeAt(e.position))&&!We(e.input.charCodeAt(e.position));)e.position++;return e.position===r&&B(e,"name of an anchor node must contain at least one character"),t.anchorStart=r,t.anchorEnd=e.position,!0}function Hr(e,t){fe(e,!1),e.lineIndent<t&&B(e,"deficient indentation")}function kt(e,t){let r=e.line;fe(e,!0),(e.line>r&&e.lineIndent<t||e.firstTabInLine!==-1&&e.lineIndent<t)&&B(e,"deficient indentation")}function is(e,t,r){if(e.firstTabInLine!==-1||e.input.charCodeAt(e.position)!==45||!Oe(e.input.charCodeAt(e.position+1)))return!1;for(Xo(e,e.position,r.anchorStart,r.anchorEnd,r.tagStart,r.tagEnd,Ue.BLOCK);e.input.charCodeAt(e.position)===45&&Oe(e.input.charCodeAt(e.position+1));){e.firstTabInLine!==-1&&(e.position=e.firstTabInLine,B(e,"tab characters must not be used in indentation"));let n=e.line;e.position++;let o=fe(e,!0)>0;if(e.firstTabInLine!==-1&&e.input.charCodeAt(e.position)===45&&Oe(e.input.charCodeAt(e.position+1))&&B(e,"bad indentation of a sequence entry"),o&&e.lineIndent<=t?ge(e):ct(e,t,Go,!1,!0),fe(e,!0),e.lineIndent<t||e.position>=e.length)break;e.lineIndent>t&&B(e,"bad indentation of a sequence entry"),e.line===n&&e.input.charCodeAt(e.position)===45&&Oe(e.input.charCodeAt(e.position+1))&&B(e,"bad indentation of a sequence entry")}return ot(e),!0}function Wr(e,t,r,n){let o=!1,s=!1,i=!1,a=!1;if(e.firstTabInLine!==-1)return!1;let l=e.input.charCodeAt(e.position);for(;l!==0;){!o&&e.firstTabInLine!==-1&&(e.position=e.firstTabInLine,B(e,"tab characters must not be used in indentation"));let p=e.input.charCodeAt(e.position+1),c=e.line;if((l===63||l===58)&&Oe(p))i||=(es(e,e.position,n.anchorStart,n.anchorEnd,n.tagStart,n.tagEnd,Ue.BLOCK),!0),l===63?(o&&ge(e),o=s=!0):(o||(ge(e),s=!0),o=!1),e.position+=1,a=!0;else{o&&=(ge(e),!1);let u=st(e);if(!ct(e,r,Zo,!1,!0))break;if(e.line===c){for(l=e.input.charCodeAt(e.position);at(l);)l=e.input.charCodeAt(++e.position);if(l===58)l=e.input.charCodeAt(++e.position),Oe(l)||B(e,"a whitespace character is expected after the key-value separator within a block mapping"),i||=(e.events.splice(u.eventsLength,0,{type:ie.MAPPING,start:u.position,anchorStart:n.anchorStart,anchorEnd:n.anchorEnd,tagStart:n.tagStart,tagEnd:n.tagEnd,style:Ue.BLOCK}),!0),s=!0,a=o=!1;else if(s)B(e,"expected ':' after a mapping key");else return n.anchorStart!==Y||n.tagStart!==Y?(it(e,u),!1):!0}else if(s)B(e,"can not read a block mapping entry; a multiline key may not be an implicit key");else return n.anchorStart!==Y||n.tagStart!==Y?(it(e,u),!1):!0}if(ct(e,t,Vt,!0,a)&&(a=!1),o||(a&&=(ge(e),!1)),fe(e,!0),l=e.input.charCodeAt(e.position),(e.line===c||e.lineIndent>t)&&l!==0)B(e,"bad indentation of a mapping entry");else if(e.lineIndent<t)break}return s?(o&&ge(e),i&&ot(e),!0):!1}function ct(e,t,r,n,o,s=!0){e.depth>=e.maxDepth&&B(e,`nesting exceeded maxDepth (${e.maxDepth})`),e.depth++;let i=1,a=!1,l=!1,p=null,c=rs(),u=r===Vt||r===Go,d=u,g=u;if(n&&fe(e,!0)&&(a=!0,i=e.lineIndent>t?1:e.lineIndent===t?0:-1),i===1)for(;;){let h=e.input.charCodeAt(e.position);if(h!==33&&h!==38||a&&i!==1)break;if(a&&g&&(c.tagStart!==Y||c.anchorStart!==Y)){let m=st(e),f=t+1;if(Wr(e,e.position-e.lineStart,f,c)&&e.events[m.eventsLength]?.type===ie.MAPPING)return e.depth--,!0;it(e,m)}if(a&&(h===33&&c.tagStart!==Y||h===38&&c.anchorStart!==Y))break;let y=st(e);if(!Gl(e,c,r===rt)&&!Ql(e,c))break;p===null&&(p=y),fe(e,!0)?(a=!0,d=g,i=e.lineIndent>t?1:e.lineIndent===t?0:-1):d=!1}if(d&&=a||o,i===1||r===Vt){let h=r===rt||r===Zo?t:t+1,y=e.position-e.lineStart;if(i===1)if(d&&(is(e,y,c)||Wr(e,y,h,c))||(function(m,f,b){let $=m.input.charCodeAt(m.position),x=$===123,S=m.position,R=!0;if($!==91&&$!==123)return!1;let k=x?125:93;for(x?es(m,S,b.anchorStart,b.anchorEnd,b.tagStart,b.tagEnd,Ue.FLOW):Xo(m,S,b.anchorStart,b.anchorEnd,b.tagStart,b.tagEnd,Ue.FLOW),m.position++;m.input.charCodeAt(m.position)!==0;){kt(m,f);let E=m.input.charCodeAt(m.position);if(E===k)return m.position++,ot(m),!0;R?E===44&&B(m,"expected the node content, but found ','"):B(m,"missed comma between flow collection entries");let T=!1,w=!1;E===63&&ke(m.input.charCodeAt(m.position+1))&&(T=w=!0,m.position+=1,kt(m,f));let O=m.line,A=st(m),C=ct(m,f,rt,!1,!0);kt(m,f),E=m.input.charCodeAt(m.position),(x||w||m.line===O)&&E===58?(T=!0,m.position++,kt(m,f),x||ts(m,A),C||ge(m),ct(m,f,rt,!1,!0)||ge(m),kt(m,f),x||ot(m)):x&&T?(C||ge(m),ge(m)):x?ge(m):T&&(ts(m,A),C||ge(m),ge(m),ot(m)),(E=m.input.charCodeAt(m.position))===44?(R=!0,m.position++):R=!1}B(m,"unexpected end of the stream within a flow collection")})(e,h,c))l=!0;else{let m=e.input.charCodeAt(e.position);if(p!==null&&s&&g&&!d&&m!==124&&m!==62){let f=st(e),b=p.position-p.lineStart;it(e,p),Wr(e,b,h,rs())&&e.events[f.eventsLength]?.type===ie.MAPPING?l=!0:it(e,f)}!l&&(u&&(function(f,b,$){let x=f.input.charCodeAt(f.position),S=we.CLIP,R=-1,k=!1;if(x!==124&&x!==62)return!1;let E=x===124?V.LITERAL_BLOCK:V.FOLDED_BLOCK;for(f.position++;f.input.charCodeAt(f.position)!==0;){let j=f.input.charCodeAt(f.position),U=Kl(j);if(j===43||j===45)S!==we.CLIP&&B(f,"repeat of a chomping mode identifier"),S=j===43?we.KEEP:we.STRIP,f.position++;else if(U>=0)U===0&&B(f,"bad explicit indentation width of a block scalar; it cannot be less than one"),k&&B(f,"repeat of an indentation width identifier"),R=b+U-1,k=!0,f.position++;else break}let T=!1;for(;at(f.input.charCodeAt(f.position));)T=!0,f.position++;T&&f.input.charCodeAt(f.position)===35&&os(f),ue(f.input.charCodeAt(f.position))?Jt(f):f.input.charCodeAt(f.position)!==0&&B(f,"a line break is expected");let w=k?R:-1,O=0,A=f.position,C=f.position;for(;f.input.charCodeAt(f.position)!==0;){let j=f.position,U=0;for(;f.input.charCodeAt(j+U)===32;)U++;let _=f.input.charCodeAt(j+U);if(_===0){w>=0?U>w&&(C=j+U):U>0&&(C=j+U);break}if(Dr(f))break;if(!k&&w===-1&&ue(_)&&(O=Math.max(O,U)),!k&&w===-1&&!ue(_)&&(_===9&&U<b&&(f.position=j+U,B(f,"tab characters must not be used in indentation")),U>=b&&U<O&&(f.position=j+U,B(f,"bad indentation of a mapping entry"))),w===-1&&_!==0&&!ue(_)&&U<b){f.lineIndent=U,f.position=j+U;break}!k&&_!==0&&!ue(_)&&w===-1&&(w=U);let N=w===-1?b+1:w;if(_!==0&&!ue(_)&&U<N){f.lineIndent=U,f.position=j+U;break}os(f),C=f.position,ue(f.input.charCodeAt(f.position))&&(Jt(f),C=f.position)}return ss(f,A,C),nt(f,A,C,$.anchorStart,$.anchorEnd,$.tagStart,$.tagEnd,E,S,w),!0})(e,h,c)||(function(f,b,$){if(f.input.charCodeAt(f.position)!==39)return!1;f.position++;let x=f.position,S=!0;for(;f.input.charCodeAt(f.position)!==0;){let R=f.input.charCodeAt(f.position);if(R===39){if(f.input.charCodeAt(f.position+1)===39){S=!1,f.position+=2;continue}let k=f.position;return f.position++,nt(f,x,k,$.anchorStart,$.anchorEnd,$.tagStart,$.tagEnd,V.SINGLE_QUOTED,we.CLIP,-1,S),!0}ue(R)?(S=!1,Hr(f,b)):f.position===f.lineStart&&lt(f)?B(f,"unexpected end of the document within a single quoted scalar"):R!==9&&R<32?B(f,"expected valid JSON character"):f.position++}B(f,"unexpected end of the stream within a single quoted scalar")})(e,h,c)||(function(f,b,$){if(f.input.charCodeAt(f.position)!==34)return!1;f.position++;let x=f.position,S=!0;for(;f.input.charCodeAt(f.position)!==0;){let R=f.input.charCodeAt(f.position);if(R===34){let k=f.position;return f.position++,nt(f,x,k,$.anchorStart,$.anchorEnd,$.tagStart,$.tagEnd,V.DOUBLE_QUOTED,we.CLIP,-1,S),!0}if(R===92){S=!1;let k=f.position,E=f.input.charCodeAt(++f.position);if(ue(E))Hr(f,b);else if(Zl(E))f.position++;else{let T=Jl(E),w=0;for(T===0&&B(f,"unknown escape sequence");T-- >0;){f.position++;let O=Vl(f.input.charCodeAt(f.position));O<0&&B(f,"expected hexadecimal character"),w=w*16+O}w>1114111&&(f.position=k,B(f,"expected a valid Unicode code point")),f.position++}}else ue(R)?(S=!1,Hr(f,b)):f.position===f.lineStart&&lt(f)?B(f,"unexpected end of the document within a double quoted scalar"):R!==9&&R<32?B(f,"expected valid JSON character"):f.position++}B(f,"unexpected end of the stream within a double quoted scalar")})(e,h,c)||(function(f,b){if(f.input.charCodeAt(f.position)!==42)return!1;(b.anchorStart!==Y||b.tagStart!==Y)&&B(f,"alias node should not have any properties"),f.position++;let $=f.position;for(;f.input.charCodeAt(f.position)!==0&&!ke(f.input.charCodeAt(f.position))&&!We(f.input.charCodeAt(f.position));)f.position++;return f.position===$&&B(f,"name of an alias node must contain at least one character"),(function(x,S,R){x.events.push({type:ie.ALIAS,anchorStart:S,anchorEnd:R})})(f,$,f.position),!0})(e,c)||(function(f,b,$,x){if(!(function(w,O){let A=w.input.charCodeAt(w.position),C=O===rt;if(A===0||ke(A)||A===35||A===38||A===42||A===33||A===124||A===62||A===39||A===34||A===37||A===64||A===96||We(A))return!1;if(A===63||A===45){let j=w.input.charCodeAt(w.position+1);if(Oe(j)||C&&We(j))return!1}return!0})(f,$))return!1;let S=f.position,R=f.position,k=f.input.charCodeAt(f.position),E=$===rt,T=!1;for(;k!==0&&!Dr(f);){if(k===58){let w=f.input.charCodeAt(f.position+1);if(Oe(w)||E&&We(w))break}else if(k===35){if(ke(f.input.charCodeAt(f.position-1)))break}else{if(E&&We(k))break;if(ue(k)){let w=f.position,O=f.line,A=f.lineStart,C=f.lineIndent;if(fe(f,!1),f.lineIndent>=b){T=!0,k=f.input.charCodeAt(f.position);continue}f.position=w,f.line=O,f.lineStart=A,f.lineIndent=C;break}}at(k)||(R=f.position+1),k=f.input.charCodeAt(++f.position)}return R!==S&&(ss(f,S,R),nt(f,S,R,x.anchorStart,x.anchorEnd,x.tagStart,x.tagEnd,V.PLAIN,we.CLIP,-1,!T),!0)})(e,h,r,c))&&(l=!0)}else i===0&&(l=d&&is(e,y,c))}return u&&=!l,!l&&(c.anchorStart!==Y||c.tagStart!==Y||u)&&(nt(e,Y,Y,c.anchorStart,c.anchorEnd,c.tagStart,c.tagEnd,V.PLAIN),l=!0),e.depth--,l||c.anchorStart!==Y||c.tagStart!==Y}function Yl(e){if(e.lineIndent>0||e.input.charCodeAt(e.position)!==37)return!1;e.position++;let t=e.position;for(;e.input.charCodeAt(e.position)!==0&&!ke(e.input.charCodeAt(e.position));)e.position++;let r=e.input.slice(t,e.position),n=[];for(r.length===0&&B(e,"directive name must not be less than one character in length");e.input.charCodeAt(e.position)!==0&&!ue(e.input.charCodeAt(e.position));){for(;at(e.input.charCodeAt(e.position));)e.position++;if(e.input.charCodeAt(e.position)===35||ue(e.input.charCodeAt(e.position))||e.input.charCodeAt(e.position)===0)break;let o=e.position;for(;e.input.charCodeAt(e.position)!==0&&!ke(e.input.charCodeAt(e.position));)e.position++;n.push(e.input.slice(o,e.position))}if(ue(e.input.charCodeAt(e.position))&&Jt(e),r==="YAML"){e.directives.some(s=>s.kind==="yaml")&&B(e,"duplication of %YAML directive"),n.length!==1&&B(e,"YAML directive accepts exactly one argument");let o=/^([0-9]+)\.([0-9]+)$/.exec(n[0]);o===null&&B(e,"ill-formed argument of the YAML directive"),parseInt(o[1],10)!==1&&B(e,"unacceptable YAML version of the document"),e.directives.push({kind:"yaml",version:n[0]})}else if(r==="TAG"){n.length!==2&&B(e,"TAG directive accepts exactly two arguments");let[o,s]=n;Qo.test(o)||B(e,"ill-formed tag handle (first argument) of the TAG directive"),Jo.call(e.tagHandlers,o)&&B(e,`there is a previously declared suffix for "${o}" tag handle`),Wl.test(s)||B(e,"ill-formed tag prefix (second argument) of the TAG directive"),e.tagHandlers[o]=s,e.directives.push({kind:"tag",handle:o,prefix:s})}return!0}function Xl(e){e.directives=[],e.tagHandlers=Object.create(null);let t=!1;for(fe(e,!0);Yl(e);)t=!0,fe(e,!0);let r=!1,n=!1,o=!0;if(e.lineIndent===0&&e.input.charCodeAt(e.position)===45&&e.input.charCodeAt(e.position+1)===45&&e.input.charCodeAt(e.position+2)===45&&Oe(e.input.charCodeAt(e.position+3))){r=!0;let a=e.line;e.position+=3,fe(e,!0),o=e.line>a}else t&&B(e,"directives end mark is expected");let s=e.events.length;if(!r&&e.position===e.lineStart&&e.input.charCodeAt(e.position)===46&&lt(e)){let a=e.line;e.position+=3,fe(e,!0),e.line===a&&e.position<e.length&&B(e,"end of the stream or a document separator is expected");return}if((function(a,l,p){a.events.push({type:ie.DOCUMENT,explicitStart:l,explicitEnd:p,directives:a.directives})})(e,r,!1),ct(e,e.lineIndent-1,Vt,!1,o,o)||ge(e),fe(e,!0),e.position===e.lineStart&&lt(e)&&(n=e.input.charCodeAt(e.position)===46)){let a=e.line;e.position+=3,fe(e,!0),e.line===a&&e.position<e.length&&B(e,"end of the stream or a document separator is expected")}let i=e.events[s];i?.type===ie.DOCUMENT&&(i.explicitEnd=n),ot(e),!n&&e.position<e.length&&!Dr(e)&&B(e,"end of the stream or a document separator is expected")}var ec={...Br,...Lr};function tc(e,t={}){let r={...ec,...t},n=String(e),o=Object.keys(Br),s=Object.keys(Lr);return(function(i,a){let l={...Lr,...a,events:i,documents:[],eventIndex:0,position:0,frames:[],anchors:new Map,nodeTags:new Map,tagHandlers:Object.create(null),totalMergeKeys:0,aliasCount:0};for(;l.eventIndex<l.events.length;){let p=l.events[l.eventIndex++];switch(l.position=Nl(p),p.type){case ie.DOCUMENT:l.anchors=new Map,l.nodeTags=new Map,l.aliasCount=0,l.tagHandlers=Object.create(null);for(let c of p.directives)c.kind==="tag"&&(l.tagHandlers[c.handle]=c.prefix);l.frames.push({kind:"document",position:l.position,value:void 0,hasValue:!1});break;case ie.SCALAR:{let{value:c,tag:u}=ql(l,p);qr(l,p,c,u,!0),Nr(l,c,u);break}case ie.SEQUENCE:{let c=Ho(l,p,"tag:yaml.org,2002:seq"),u=l.schema.lookupSequenceTag(c);u||pe(l,`unknown sequence tag !<${c}>`);let d=u.create(c),g=qr(l,p,d,u,u.carrierIsResult);l.frames.push({kind:"sequence",position:l.position,value:d,tag:u,anchor:g,index:0});break}case ie.MAPPING:{let c=Ho(l,p,"tag:yaml.org,2002:map"),u=l.schema.lookupMappingTag(c);u||pe(l,`unknown mapping tag !<${c}>`);let d=u.create(c),g=qr(l,p,d,u,u.carrierIsResult);l.frames.push({kind:"mapping",position:l.position,value:d,tag:u,anchor:g,key:void 0,keyPosition:l.position,hasKey:!1,keyIsMerge:!1,overridable:null});break}case ie.ALIAS:{l.maxAliases!==-1&&++l.aliasCount>l.maxAliases&&pe(l,`aliases exceeded maxAliases (${l.maxAliases})`);let c=l.source.slice(p.anchorStart,p.anchorEnd),u=l.anchors.get(c);u||pe(l,`unidentified alias "${c}"`),u.isValueFinal||pe(l,`recursive alias "${c}" is not supported for tag ${u.tag.tagName} because it uses finalize()`),Nr(l,u.value,u.tag);break}case ie.POP:{let c=l.frames.pop();if(c.kind==="mapping"&&c.hasKey&&(l.position=c.keyPosition,pe(l,"incomplete mapping pair in event stream")),c.kind==="document")l.documents.push(c.value);else{let u=c.tag.carrierIsResult?c.value:Do(l,c.position,c.tag,c.value);c.anchor&&(c.anchor.value=u,c.anchor.isValueFinal=!0),Nr(l,u,c.tag)}}}}return l.documents})((function(i,a){let l=i.indexOf("\0");l!==-1&&He.throwAt(i,l,"null byte is not allowed in input",a?.filename);let p={...Br,...a,input:[i,"\0"].join(""),length:i.length,position:0,line:0,lineStart:0,lineIndent:0,firstTabInLine:-1,depth:0,directives:[],tagHandlers:Object.create(null),events:[]};for(;p.position<p.length&&(ns(p),fe(p,!0),!(p.position>=p.length));){let c=p.position;Xl(p),p.position===c&&B(p,"can not read a document")}return p.events})(n,To(r,o)),{...To(r,s),source:n})}function as(e,t){let r=tc(e,t);if(r.length===0)throw new He("expected a document, but the input is empty");if(r.length===1)return r[0];throw new He("expected a single document in the stream, but found more")}function Zt(e,t){return!!(e&1<<t)}var ls={applyQuoteFlowKeysOption:function(e){e.presenterOptions.quoteFlowKeys&&e.isKey&&e.flowOnly&&e.style===V.PLAIN&&(e.style=V.DOUBLE_QUOTED)},doubleQuoteForInvisibles:function(e){e.style===V.PLAIN&&/[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(e.node.value)&&(e.style=V.DOUBLE_QUOTED)},doubleQuoteWhitespaceOnly:function(e){e.style===V.PLAIN&&/^\s+$/.test(e.node.value)&&(e.style=V.DOUBLE_QUOTED)},applyForceQuotesOption:function(e){e.presenterOptions.forceQuotes&&(e.isKey||e.style!==V.PLAIN||e.node.tag===e.presenterOptions.schema.defaultScalarTag.tagName&&(e.style=e.node.value.includes(`
`)?V.DOUBLE_QUOTED:cs(e)))},tryLongOrMultilineAsBlock:function(e){if(e.style!==V.PLAIN||e.isKey)return;let t=e.node.value,r=t.indexOf(`
`)!==-1;if(!Zt(e.allowedStylesMask,V.LITERAL_BLOCK)){r&&(e.style=V.DOUBLE_QUOTED);return}let n=e.presenterOptions.lineWidth;if(n===-1){r&&(e.style=V.LITERAL_BLOCK);return}let o=Math.max(Math.min(n,40),n-e.shiftOfContent),s=0,i=!1;for(;s<=t.length;){let a=t.length,l=t.indexOf(`
`,s);l!==-1&&(a=l);let p=t.slice(s,a);if(p.length>o&&p[0]!==" "&&/ [^ \t]/.test(p)&&(i=!0),l===-1)break;s=l+1}i?e.style=V.FOLDED_BLOCK:r&&(e.style=V.LITERAL_BLOCK)},forbidRootBlockScalarWithIndentIndicator:function(e){e.parent===null&&(e.style===V.LITERAL_BLOCK||e.style===V.FOLDED_BLOCK)&&/^\n* /.test(e.node.value)&&(e.style=V.DOUBLE_QUOTED)},quoteInvalidPlain:function(e){e.style===V.PLAIN&&!Zt(e.allowedStylesMask,V.PLAIN)&&(e.style=cs(e))},fallbackToDoubleQuoted:function(e){Zt(e.allowedStylesMask,e.style)||(e.style=V.DOUBLE_QUOTED)}};function cs(e){return e.presenterOptions.quoteStyle==="single"&&Zt(e.allowedStylesMask,V.SINGLE_QUOTED)?V.SINGLE_QUOTED:V.DOUBLE_QUOTED}var Kr="[ \\t]",us="(?:(?!(?:[\\n\\r]|\\uFEFF))[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}])",ut=`(?:(?!${Kr})${us})`,ps="[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]",ds="[-?:,\\[\\]{}#&*!|>'\"%@`]",Vr=`(?:(?![,\\[\\]{}])${ut})`,rc=`(?:(?:(?!${ds})${ut})|[?:-](?=${ut}))`,nc=`(?:(?:(?!${ds})${ut})|[?:-](?=${Vr}))`,fs=`(?:(?:(?![:#])${ut})|:(?=${ut}))#*`,hs=`(?:(?:(?![:#])${Vr})|:(?=${Vr}))#*`,ms=`(?:${Kr}*${fs})*`,gs=`(?:${Kr}*${hs})*`,ys=`${rc}#*${ms}`,ws=`${nc}#*${gs}`,oc=`\\n+${fs}${ms}`,sc=`\\n+${hs}${gs}`,ic=`${ys}(?:${oc})*`,ac=`${ws}(?:${sc})*`;RegExp(`^(?:${ic})$`,"u"),RegExp(`^(?:${ac})$`,"u"),RegExp(`^(?:${ys})$`,"u"),RegExp(`^(?:${ws})$`,"u"),RegExp(`^(?:${ps})*$`,"u"),RegExp(`^(?:${ps}|\\n)*$`,"u"),RegExp(`^(?:${us}|\\n)*$`,"u"),Object.keys(ls).map(e=>Reflect.get(ls,e)),ie.DOCUMENT,ie.SEQUENCE,ie.MAPPING,ie.SCALAR,ie.ALIAS,ie.POP,V.PLAIN,V.SINGLE_QUOTED,V.DOUBLE_QUOTED,V.LITERAL_BLOCK,V.FOLDED_BLOCK,Ue.BLOCK,Ue.FLOW,we.CLIP,we.STRIP,we.KEEP;var Gt=zo.withTags([Co]),$t=Object.create(Gt);$t.lookupScalarTag=e=>Gt.lookupScalarTag(e)??wo,$t.lookupSequenceTag=e=>Gt.lookupSequenceTag(e)??jo,$t.lookupMappingTag=e=>Gt.lookupMappingTag(e)??_o;var lc=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u0084\u0086-\u009f￾￿]/g;function Re(e,t,r){if(!t||typeof t.reference!="string")return t;let n=t.reference.match(/^\$components\.([A-Za-z]+)\.([A-Za-z0-9_.-]+)$/);if(!n||n[1]!==r)return null;let o=e?.components?.[r]?.[n[2]];return o?{...o,...t.value===void 0?{}:{value:t.value}}:null}var bs=["url","method","statusCode","request","response","inputs","outputs","steps","workflows","sourceDescriptions","components"],vs=["message","self"],ks=["header","query","path","body"],cc={request:ks,response:ks,message:["header","payload"]},uc=["inputs","parameters","successActions","failureActions"],pc=/\$([A-Za-z][A-Za-z0-9_]*)((?:\.[^\s.#{}()[\]'"=!<>&|,]+)*)(#[^\s{}'"=!<>&|,)]*)?/g;function dc(e,t){let r=Array.from({length:t.length+1},(n,o)=>o);for(let n=1;n<=e.length;n++){let o=r[0];r[0]=n;for(let s=1;s<=t.length;s++){let i=Math.min(r[s]+1,r[s-1]+1,o+(e[n-1]===t[s-1]?0:1));o=r[s],r[s]=i}}return r[t.length]}var $e=(e,t,r="")=>{let n=(function(o,s){let i=String(o).toLowerCase(),a="",l=1/0;for(let p of s){let c=dc(i,String(p).toLowerCase());c<l&&([a,l]=[p,c])}return l<=(i.length>=5?2:1)?a:""})(e,t);return n?`: did you mean "${r}${n}"?`:""};function $s(e,t){if(typeof t?.channelPath=="string")return"asyncapi";let r=t?.operationId??t?.operationPath;if(typeof r!="string")return null;let n=(Array.isArray(e?.sourceDescriptions)?e.sourceDescriptions:[]).filter(i=>i?.name&&(i.type||"openapi")!=="arazzo"),o=/\$sourceDescriptions\.([A-Za-z0-9_-]+)\./.exec(r)?.[1],s=o?n.find(i=>i.name===o):n.length===1&&n[0];return s?s.type||"openapi":null}function Jr(e,t,r=[]){if(typeof e=="string")r.push({text:e,path:t});else if(Array.isArray(e))e.forEach((n,o)=>Jr(n,`${t}[${o}]`,r));else if(e&&typeof e=="object")for(let[n,o]of Object.entries(e))Jr(o,`${t}.${n}`,r);return r}function xs(e,t){let r=t?.inputs,n=typeof r?.$ref=="string"&&r.$ref.match(/^#\/components\/inputs\/(.+)$/);return n&&(r=e?.components?.inputs?.[n[1]]),!r||typeof r!="object"||r.$ref||!r.properties||typeof r.properties!="object"||r.allOf||r.anyOf||r.oneOf||r.patternProperties||r.additionalProperties?null:Object.keys(r.properties)}var Ss=/^(\{\$sourceDescriptions\.[A-Za-z0-9_-]+\.url\}|\$sourceDescriptions\.[A-Za-z0-9_-]+(\.url)?)#\/.+/,fc=e=>{let t=0,r="",n="";for(let o=0;o<e.length;o++){let s=e[o];r?s==="\\"?o++:s===r&&(r=""):s==="'"||s==='"'?r=s:s==="["?t++:s==="]"?t--:t||(n+=s)}return n},hc=["action","correlationId"],As=new Set(["end","goto","retry"]);function Qt(e){return(Array.isArray(e)?e:[]).flatMap((t,r)=>t&&typeof t.condition=="string"?[{index:r,condition:t.condition,context:t.context||"",type:typeof t.type=="string"?t.type:t.type?.type||"simple"}]:[])}function Is(e,t,r){return(Array.isArray(t)?t:[]).flatMap((n,o)=>{let s=Re(e,n,r);return!s||!As.has(s.type)?[]:[{index:o,type:s.type,name:s.name||"",stepId:s.stepId||"",workflowId:s.workflowId||"",retryAfter:s.retryAfter,retryLimit:s.retryLimit,criteria:Qt(s.criteria)}]})}function pt(e,t){let r=new Set(e.map(n=>n.name).filter(Boolean));return[...e,...t.filter(n=>!n.name||!r.has(n.name))]}var Cs={apiKey:["apiKey"],basic:["username","password"],bearer:["token"]};function Es(e){if(!e||typeof e!="object")return null;if(e.type==="apiKey")return"apiKey";if(e.type==="oauth2"||e.type==="openIdConnect")return"bearer";if(e.type==="http"){let t=String(e.scheme||"").toLowerCase();if(t==="basic"||t==="bearer")return t}return null}function Zr(e){return!e||typeof e!="object"?"":e.type==="apiKey"?["apiKey",e.in,e.name].filter(Boolean).join(" "):e.type==="http"?String(e.scheme||"http").toLowerCase():String(e.type||"")}function Os(e){return(Array.isArray(e)?e:[]).map((t,r)=>({e:t,index:r})).filter(({e:t})=>t&&typeof t=="object").map(({e:t,index:r})=>{let n={index:r,values:t.values&&typeof t.values=="object"?t.values:{}};return typeof t.schemeName=="string"&&(n.schemeName=t.schemeName),t.scheme&&typeof t.scheme=="object"&&(n.scheme=t.scheme),n})}function Rs(e,t){return[...Os(e?.["x-security"]).map(r=>({...r,inherited:!0})),...Os(t?.["x-security"]).map(r=>({...r,inherited:!1}))]}function js(e,t){if(e===void 0)return[];if(!Array.isArray(e))return[{path:t,message:"must be a list"}];let r=[];return e.forEach((n,o)=>{let s=`${t}[${o}]`;if(!n||typeof n!="object"){r.push({path:s,message:"must be an object"});return}let i=typeof n.schemeName=="string"&&n.schemeName!=="",a=n.scheme&&typeof n.scheme=="object";i===!!a&&r.push({path:s,message:"needs exactly one of schemeName or scheme"}),n.values&&typeof n.values=="object"||r.push({path:`${s}.values`,message:"is required"}),a&&!Es(n.scheme)?r.push({path:`${s}.scheme`,message:`${Zr(n.scheme)||"this scheme"} is not supported: use apiKey, http basic or http bearer`}):!a||n.scheme.type!=="apiKey"||n.scheme.name&&["header","query","cookie"].includes(n.scheme.in)||r.push({path:`${s}.scheme`,message:"an apiKey scheme needs a name and in: header, query or cookie"})}),r}var Gr=["get","post","put","patch","delete","head","options","connect","trace"],Qr=e=>String(e).includes("$");function Ts(e){try{return["http:","https:"].includes(new URL(String(e)).protocol)}catch{return!1}}function _s(e){let t=e?.["x-operation"];return!t||typeof t!="object"?null:{method:typeof t.method=="string"?t.method.toLowerCase():"",url:typeof t.url=="string"?t.url:""}}function mc(e,t){let r=e?.["x-operation"];if(r===void 0)return[];if(!r||typeof r!="object")return[{path:t,message:"must be an object"}];let n=[];return typeof r.url!="string"||!r.url?n.push({path:`${t}.url`,message:"is required"}):!Qr(r.url)&&!Ts(r.url)&&n.push({path:`${t}.url`,message:"must be an absolute http or https URL, or a runtime expression"}),typeof r.method!="string"||!r.method?n.push({path:`${t}.method`,message:"is required"}):Gr.includes(r.method.toLowerCase())||n.push({path:`${t}.method`,message:`must be one of ${Gr.map(o=>o.toUpperCase()).join(", ")}`}),(Array.isArray(e["x-security"])?e["x-security"]:[]).forEach((o,s)=>{o&&typeof o=="object"&&o.schemeName&&n.push({path:`${t.replace(/x-operation$/,"x-security")}[${s}].schemeName`,message:"can't be used with x-operation, which has no source: define the scheme inline"})}),n}var gc=new Set(["openapi","arazzo","asyncapi"]);function Yr(e){if(e&&typeof e=="object")return e;let t=String(e??"").trim();if(!t)throw Error("The document is empty");let r=t.startsWith("{")?JSON.parse(t):(function(n){let o=String(n),s;if(!/\S/.test(o))return null;try{s=as(o,{schema:$t})}catch(i){let a=o.replace(lc,"");if(a===o){if(/^(\s*(#[^\n]*)?\n?)*$/.test(o))return null;throw i}s=as(a,{schema:$t})}return s===void 0?null:s})(t);if(!r||typeof r!="object")throw Error("The document is not an object");return r}function te(e,t,r){return{level:e,path:t,message:r}}function Yt(e,t,r,n,o,s,i){t!==void 0&&(Array.isArray(t)?t.forEach((a,l)=>{let p=`${n}[${l}]`,c=Re(e,a,r);c?As.has(c.type)?(c.type==="retry"&&r==="successActions"&&i.push(te("error",`${p}.type`,"retry is only allowed on failure")),c.stepId&&c.workflowId&&i.push(te("error",p,"has both stepId and workflowId")),c.type==="goto"&&!c.stepId&&!c.workflowId&&i.push(te("error",p,"goto needs a stepId or a workflowId")),c.stepId&&!o.has(c.stepId)&&i.push(te("error",`${p}.stepId`,`no step "${c.stepId}"`)),c.workflowId&&!c.workflowId.startsWith("$")&&!s.has(c.workflowId)&&i.push(te("error",`${p}.workflowId`,`no workflow "${c.workflowId}"`))):i.push(te("error",`${p}.type`,"must be end, goto or retry")):i.push(te("error",p,`unresolved reference ${a?.reference}`))}):i.push(te("error",n,"must be a list of actions")))}function yc(e){let t=[];if(!e||typeof e!="object")return[te("error","","not an object")];typeof e.arazzo=="string"&&/^1\.\d+(\.\d+)?/.test(e.arazzo)||t.push(te("error","arazzo","must be an Arazzo 1.x version string")),e.info?.title||t.push(te("error","info.title","is required")),e.info?.version||t.push(te("error","info.version","is required"));let r=Array.isArray(e.sourceDescriptions)?e.sourceDescriptions:[];r.length||t.push(te("error","sourceDescriptions","needs at least one source"));let n=new Set;r.forEach((i,a)=>{let l=`sourceDescriptions[${a}]`;i?.name?n.has(i.name)?t.push(te("error",`${l}.name`,"is a duplicate")):n.add(i.name):t.push(te("error",`${l}.name`,"is required")),i?.url||t.push(te("error",`${l}.url`,"is required")),i?.type&&!gc.has(i.type)&&t.push(te("warning",`${l}.type`,`unknown type "${i.type}"`))});let o=Array.isArray(e.workflows)?e.workflows:[];o.length||t.push(te("error","workflows","needs at least one workflow"));let s=new Set;return o.forEach((i,a)=>{i?.workflowId?s.has(i.workflowId)?t.push(te("error",`workflows[${a}].workflowId`,"is a duplicate")):s.add(i.workflowId):t.push(te("error",`workflows[${a}].workflowId`,"is required"))}),o.forEach((i,a)=>{let l=`workflows[${a}]`,p=Array.isArray(i?.steps)?i.steps:[];p.length||t.push(te("error",`${l}.steps`,"needs at least one step"));let c=new Set;p.forEach((u,d)=>{let g=`${l}.steps[${d}]`;u?.stepId?c.has(u.stepId)?t.push(te("error",`${g}.stepId`,"is a duplicate")):c.add(u.stepId):t.push(te("error",`${g}.stepId`,"is required")),["operationId","operationPath","workflowId","channelPath","x-operation"].filter(h=>u?.[h]).length!==1&&t.push(te("error",g,"needs exactly one of operationId, operationPath, workflowId or x-operation"));for(let h of mc(u,`${g}.x-operation`))t.push(te("error",h.path,h.message));u?.workflowId&&!u.workflowId.startsWith("$")&&!s.has(u.workflowId)&&t.push(te("error",`${g}.workflowId`,`no workflow "${u.workflowId}"`))}),(i?.dependsOn||[]).forEach((u,d)=>{!String(u).startsWith("$")&&!s.has(u)&&t.push(te("error",`${l}.dependsOn[${d}]`,`no workflow "${u}"`))}),Yt(e,i?.successActions,"successActions",`${l}.successActions`,c,s,t),Yt(e,i?.failureActions,"failureActions",`${l}.failureActions`,c,s,t),p.forEach((u,d)=>{let g=`${l}.steps[${d}]`;Yt(e,u?.onSuccess,"successActions",`${g}.onSuccess`,c,s,t),Yt(e,u?.onFailure,"failureActions",`${g}.onFailure`,c,s,t),(Array.isArray(u?.parameters)?u.parameters:[]).forEach((h,y)=>{let m=h?.["x-allowReserved"];m!==void 0&&typeof m!="boolean"&&t.push(te("error",`${g}.parameters[${y}].x-allowReserved`,"must be true or false"))});for(let h of js(u?.["x-security"],`${g}.x-security`))t.push(te("error",h.path,h.message))});for(let u of js(i?.["x-security"],`${l}.x-security`))t.push(te("error",u.path,u.message))}),[...t,...(function(i){let a=[],l=Number(String(i?.arazzo||"").match(/^1\.(\d+)/)?.[1]||0),p=l>=1?[...bs,...vs]:bs,c=(Array.isArray(i?.workflows)?i.workflows:[]).filter(Boolean),u=new Map(c.map($=>[$.workflowId,$])),d=(Array.isArray(i?.sourceDescriptions)?i.sourceDescriptions:[]).map($=>$?.name).filter(Boolean),g=$=>$?.outputs&&typeof $.outputs=="object"?Object.keys($.outputs):[];function h($,x,S,R,k,E){let T=(C,j="error")=>a.push({level:j,path:k,message:C});if(!p.includes(x)){if(vs.includes(x))return T(`"$${x}" is an Arazzo 1.1 expression`);let C=$e(x,p,"$");return E&&!C?void 0:T(`unknown expression "${$}"${C}`,E?"warning":"error")}let[w,O,A]=S;switch(x){case"statusCode":case"url":case"method":S.length&&T(`"${$}": nothing comes after $${x}`);break;case"request":case"response":case"message":{let C=cc[x],j=R.step,U=j&&(j.workflowId||j["x-operation"]||$s(i,j)==="openapi");x==="message"&&U?T(`"${$}": $message is what an AsyncAPI step receives; this step has a $response`):w==="payload"&&O?T(`"${$}": after $message.payload comes a JSON pointer ($message.payload#/${O})`):w==="body"&&O?T(`"${$}": the specification writes a JSON pointer after body ($${x}.body#/${S.slice(1).join("/")})`,"warning"):w==="headers"?T(`"${$}": the specification writes $${x}.header.<name>`,"warning"):C.includes(w)?!O&&w!=="body"&&w!=="payload"&&T(`"${$}": $${x}.${w} needs a name`):T(`"${$}": after $${x} comes ${C.join(", ").replace(/, ([^,]+)$/," or $1")}${w?$e(w,C):""}`);break}case"inputs":{if(!w)return T(`"${$}": $inputs needs a name`);let C=R.inputs;C&&!C.includes(w)&&T(`"${$}": workflow "${R.id}" has no input "${w}"${$e(w,C)}`);break}case"outputs":w||T(`"${$}": $outputs needs a name`);break;case"steps":{if(!w)return T(`"${$}": $steps needs a step id`);let C=R.steps.get(w);if(!C)return T(`refers to unknown step "${w}"${$e(w,[...R.steps.keys()])}`);if(O!=="outputs")return T(`"${$}": after the step id comes "outputs" ($steps.${w}.outputs.<name>)`);if(!A)return T(`"${$}": needs the output's name ($steps.${w}.outputs.<name>)`);let j=g(C);j.includes(A)||T(`"${$}": step "${w}" has no output "${A}"${$e(A,j)}`);break}case"workflows":{if(!w)return T(`"${$}": $workflows needs a workflow id`);let C=u.get(w);if(!C)return T(`"${$}": no workflow "${w}"${$e(w,[...u.keys()])}`);if(O==="steps"&&l>=1){let U=(Array.isArray(C.steps)?C.steps:[]).filter(Boolean),_=U.find(N=>N.stepId===A);if(!A)return T(`"${$}": needs a step id after steps`);if(!_)return T(`"${$}": workflow "${w}" has no step "${A}"${$e(A,U.map(N=>N.stepId).filter(Boolean))}`);if(S.length>3){let N=g(_);if(S[3]!=="outputs"||!S[4])return T(`"${$}": after the step id comes "outputs" and the output's name`);N.includes(S[4])||T(`"${$}": step "${A}" has no output "${S[4]}"${$e(S[4],N)}`)}break}if(O!=="outputs"&&O!=="inputs")return T(`"${$}": after the workflow id comes "inputs" or "outputs"`);if(!A)return T(`"${$}": needs a name after ${O}`);let j=O==="outputs"?g(C):xs(i,C);j&&!j.includes(A)&&T(`"${$}": workflow "${w}" has no ${O.slice(0,-1)} "${A}"${$e(A,j)}`);break}case"sourceDescriptions":w?d.includes(w)||T(`"${$}": no source description "${w}"${$e(w,d)}`):T(`"${$}": $sourceDescriptions needs a name`);break;case"components":{if(!uc.includes(w))return T(`"${$}": after $components comes inputs, parameters, successActions or failureActions`);let C=S.slice(1).join(".");if(!C)return T(`"${$}": needs the component's name`);let j=Object.keys(i?.components?.[w]||{});j.includes(C)||T(`"${$}": no ${w} component "${C}"${$e(C,j)}`)}}}function y($,x,S,R="expression"){for(let{text:k,path:E}of Jr($,x)){let T=new Set;for(let w of k.matchAll(pc)){if(T.has(w[0]))continue;T.add(w[0]);let O=w[2]?w[2].slice(1).split("."):[],A=w.index===0||k[w.index-1]==="{",C=R==="text"||R==="value"&&!A;h(w[0],w[1],O,S,E,C)}}}function m($,x,S){Array.isArray($)&&$.forEach((R,k)=>{if(!R||typeof R!="object")return;let E=`${x}[${k}]`;y(R.context,`${E}.context`,S);let T=typeof R.type=="object"?R.type?.type:R.type;T&&T!=="simple"||y(R.condition,`${E}.condition`,S)})}function f($,x,S,R){Array.isArray($)&&$.forEach((k,E)=>{let T=Re(i,k,x);T&&(m(T.criteria,`${S}[${E}].criteria`,R),typeof T.workflowId=="string"&&T.workflowId.startsWith("$")&&y(T.workflowId,`${S}[${E}].workflowId`,R))})}let b=$=>(Array.isArray($)?$:[]).map(x=>x&&typeof x=="object"?Re(i,x,"parameters")?.value:void 0);return(Array.isArray(i?.workflows)?i.workflows:[]).forEach(($,x)=>{if(!$||typeof $!="object")return;let S=`workflows[${x}]`,R=(Array.isArray($.steps)?$.steps:[]).filter(Boolean),k={id:$.workflowId,inputs:xs(i,$),steps:new Map(R.filter(E=>E.stepId).map(E=>[E.stepId,E]))};y($.outputs,`${S}.outputs`,k),y($.dependsOn,`${S}.dependsOn`,k),b($.parameters).forEach((E,T)=>y(E,`${S}.parameters[${T}].value`,k,"value")),f($.successActions,"successActions",`${S}.successActions`,k),f($.failureActions,"failureActions",`${S}.failureActions`,k),y($["x-security"],`${S}.x-security`,k,"text"),(Array.isArray($.steps)?$.steps:[]).forEach((E,T)=>{if(!E||typeof E!="object")return;let w=`${S}.steps[${T}]`,O={...k,step:E};y(E.dependsOn,`${w}.dependsOn`,O),b(E.parameters).forEach((A,C)=>y(A,`${w}.parameters[${C}].value`,O,"value")),y(E.requestBody?.payload,`${w}.requestBody.payload`,O,"text"),(Array.isArray(E.requestBody?.replacements)?E.requestBody.replacements:[]).forEach((A,C)=>y(A?.value,`${w}.requestBody.replacements[${C}].value`,O,"value")),m(E.successCriteria,`${w}.successCriteria`,O),f(E.onSuccess,"successActions",`${w}.onSuccess`,O),f(E.onFailure,"failureActions",`${w}.onFailure`,O),y(E.outputs,`${w}.outputs`,O),y(E["x-security"],`${w}.x-security`,O,"text"),y(E["x-operation"],`${w}.x-operation`,O,"value"),typeof E.workflowId=="string"&&E.workflowId.startsWith("$")&&y(E.workflowId,`${w}.workflowId`,O),typeof E.operationId=="string"&&E.operationId.startsWith("$")&&y(E.operationId,`${w}.operationId`,O),typeof E.operationPath=="string"&&y(E.operationPath,`${w}.operationPath`,O),typeof E.channelPath=="string"&&y(E.channelPath,`${w}.channelPath`,O)})}),a})(e),...(function(i){let a=[],l=(g,h,y)=>a.push({level:"error",path:g,message:h,...y&&{runs:!0}}),p=(Array.isArray(i?.sourceDescriptions)?i.sourceDescriptions:[]).filter(g=>g?.name&&(g.type||"openapi")!=="arazzo");function c(g,h,y){if(!Array.isArray(g))return;let m=new Map;g.forEach((f,b)=>{if(!f||typeof f!="object")return;let $=Re(i,f,"parameters");if(!$){l(`${h}[${b}].reference`,`unresolved reference ${f.reference}`);return}if(y&&$.in!==void 0&&l(`${h}[${b}].in`,'a parameter of an action takes no "in": it is an input of the workflow the action goes to',!0),typeof $.name!="string")return;let x=`${$.in??""} ${$.name}`;m.has(x)?l(`${h}[${b}]`,`repeats ${h.split(".").pop()}[${m.get(x)}]: a parameter is unique by name and in`,!0):m.set(x,b)})}function u(g,h){Array.isArray(g)&&g.forEach((y,m)=>{if((y?.type&&typeof y.type=="object"?y.type.type:y?.type)!=="jsonpath"||typeof y.condition!="string")return;let f=y.condition.trim();(!f.startsWith("$")||/[=!<>&|]|\s/.test(fc(f)))&&l(`${h}[${m}].condition`,"a jsonpath condition is a JSONPath query; write a comparison as a filter ($[?@.status == 'ok'])")})}function d(g,h,y){Array.isArray(g)&&g.forEach((m,f)=>{let b=Re(i,m,h);b&&(c(b.parameters,`${y}[${f}].parameters`,!0),u(b.criteria,`${y}[${f}].criteria`))})}return(Array.isArray(i?.workflows)?i.workflows:[]).forEach((g,h)=>{if(!g||typeof g!="object")return;let y=`workflows[${h}]`,m=(Array.isArray(g.steps)?g.steps:[]).filter(b=>b&&typeof b=="object"),f=new Set(m.map(b=>b.stepId).filter(Boolean));c(g.parameters,`${y}.parameters`),d(g.successActions,"successActions",`${y}.successActions`),d(g.failureActions,"failureActions",`${y}.failureActions`),(Array.isArray(g.steps)?g.steps:[]).forEach((b,$)=>{if(!b||typeof b!="object")return;let x=`${y}.steps[${$}]`;c(b.parameters,`${x}.parameters`),d(b.onSuccess,"successActions",`${x}.onSuccess`),d(b.onFailure,"failureActions",`${x}.onFailure`),u(b.successCriteria,`${x}.successCriteria`),b.workflowId&&b.requestBody!==void 0&&l(`${x}.requestBody`,"a step that calls a workflow takes no requestBody: pass its inputs as parameters",!0),(Array.isArray(b.dependsOn)?b.dependsOn:[]).forEach((R,k)=>{typeof R=="string"&&!R.startsWith("$")&&!f.has(R)&&l(`${x}.dependsOn[${k}]`,`no step "${R}"`,!0)}),typeof b.operationPath=="string"&&!Ss.test(b.operationPath)&&l(`${x}.operationPath`,"must be {$sourceDescriptions.<name>.url}#/paths/<path>/<method>, the path's slashes written ~1"),typeof b.channelPath=="string"&&!Ss.test(b.channelPath)&&l(`${x}.channelPath`,"must be {$sourceDescriptions.<name>.url}#/channels/<channel>"),typeof b.operationId=="string"&&!b.operationId.startsWith("$")&&p.length>1&&l(`${x}.operationId`,`with more than one source description, write it as $sourceDescriptions.<name>.${b.operationId}`,!0);let S=$s(i,b);if(S==="openapi"||b.workflowId)for(let R of hc)b[R]!==void 0&&l(`${x}.${R}`,`"${R}" is for a step of an AsyncAPI source${b.workflowId?"":"; this step's source is OpenAPI"}`,!0);else S==="asyncapi"&&b.operationId&&b.action===void 0&&l(x,'a step of an AsyncAPI source needs an "action": send or receive',!0)})}),a})(e)]}var wc=["get","put","post","delete","options","head","patch","trace","query"];function bc(e,t){let r=typeof t?.$ref=="string"&&t.$ref.match(/^#\/(?:components\/)?parameters\/(.+)$/);if(!r)return t;let n=r[1].replace(/~1/g,"/").replace(/~0/g,"~");return e?.components?.parameters?.[n]??e?.parameters?.[n]}function zs(e,t=r=>r){let r=new Set;for(let n of e)for(let o of Array.isArray(n)?n:[]){let s=t(o);s?.in==="query"&&s.allowReserved===!0&&s.name&&r.add(s.name)}return[...r]}function Xt(e){let t=new Map,r=new Map;for(let[n,o]of Object.entries(e?.paths||{}))if(o&&typeof o=="object")for(let s of wc){let i=o[s];if(!i||typeof i!="object")continue;let a={operationId:i.operationId||"",method:s,path:n,summary:i.summary||""},l=i.security??e.security;l!==void 0&&(a.security=l);let p=zs([o.parameters,i.parameters],c=>bc(e,c));p.length&&(a.allowReserved=p),i.operationId&&t.set(i.operationId,a),r.set(`${s} ${n}`,a)}return{byId:t,byPath:r}}function Xr(e){let t=new Map,r=new Map;for(let n of e?.tags||[])for(let o of n?.paths||[]){if(!o?.method||!o.path||o.isWebhook)continue;let s=o.method.toLowerCase(),i={operationId:o.operationId||"",method:s,path:o.path,summary:o.summary||""};o.security!==void 0&&(i.security=o.security);let a=zs([o.parameters]);a.length&&(i.allowReserved=a);let l=`${s} ${o.path}`;r.has(l)||(o.operationId&&t.set(o.operationId,i),r.set(l,i))}return{byId:t,byPath:r}}function vc(e){return decodeURIComponent(e).replace(/~1/g,"/").replace(/~0/g,"~")}function Ps(e,t){if(!t?.size)return null;if(e.operationId){let r="",n=e.operationId,o=n.match(/^\$sourceDescriptions\.([A-Za-z0-9_-]+)\.(.+)$/);o&&([,r,n]=o);for(let[s,i]of t){if(r&&s!==r)continue;let a=i.byId.get(n);if(a)return{source:s,...a}}return null}if(e.operationPath){let r=e.operationPath.match(/^\{\$sourceDescriptions\.([A-Za-z0-9_-]+)\.url\}#(.*)$/);if(!r)return null;let[,n,o]=r,s=o.split("/").slice(1).map(vc);if(s.length!==3||s[0]!=="paths")return null;let i=t.get(n)?.byPath.get(`${s[2].toLowerCase()} ${s[1]}`);return i?{source:n,...i}:null}return null}var kc=/\$(inputs|steps|workflows)\.([A-Za-z0-9_-]+)(?:\.([A-Za-z0-9_-]+)(?:\.([A-Za-z0-9_-]+))?)?/g;function en(e,t,r){if(typeof e=="string")for(let n of e.matchAll(kc)){let[o,s,i,a,l]=n,p;p=s==="inputs"?{kind:"input",name:i,expr:o}:s==="steps"&&a==="outputs"&&l?{kind:"step",stepId:i,name:l,expr:o}:s==="steps"?{kind:"step",stepId:i,name:"",expr:o}:a==="outputs"&&l?{kind:"workflow",workflowId:i,name:l,expr:o}:{kind:"workflow",workflowId:i,name:"",expr:o},r.has(o)||(r.add(o),t.push(p))}else if(Array.isArray(e))for(let n of e)en(n,t,r);else if(e&&typeof e=="object")for(let n of Object.values(e))en(n,t,r)}function xt(e){let t=[];return en(e,t,new Set),t}function tn(e){let t=/^\$sourceDescriptions\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(e||"");return t?{source:t[1],workflowId:t[2]}:null}var Us=({index:e,...t})=>t,$c=e=>Qt(e).map(Us);function er(e,t,r,n,o){return Is(e,t,r).map(s=>{let i=s.criteria.map(Us);return{outcome:n,type:s.type,name:s.name,stepId:s.stepId,workflowId:s.workflowId,retryAfter:s.retryAfter,retryLimit:s.retryLimit,criteria:i,conditional:i.length>0,inherited:o}})}function Ms(e){let t=e.findIndex(r=>!r.conditional);return e.map((r,n)=>({...r,shadowed:t>=0&&n>t}))}function Ls(e){if(typeof e=="string"){let t=e.trim(),r=t.match(/^\$inputs\.([A-Za-z0-9_-]+)$/);return r?{kind:"input",name:r[1],text:r[1]}:(r=t.match(/^\$steps\.([A-Za-z0-9_-]+)\.outputs\.([A-Za-z0-9_-]+)$/))?{kind:"step",stepId:r[1],name:r[2],text:`${r[1]}.${r[2]}`}:t.includes("$")?{kind:"expression",text:t}:{kind:"value",text:t}}return{kind:"value",text:e===void 0?"":JSON.stringify(e)}}function Ns(e,t,r){for(let[n,o]of Object.entries(e)){let s=`${t}.${n}`;o&&typeof o=="object"&&!Array.isArray(o)&&Object.keys(o).length?Ns(o,s,r):r.push({name:s,in:"body",value:o})}}function xc(e,t,r=[],n=null){let o=n&&Qr(n.url)?[{name:"url",in:"url",value:n.url}]:[];o.push(...e.map(i=>({name:i.name,in:i.in,value:i.value})));let s=t?.payload;s&&typeof s=="object"&&!Array.isArray(s)?Ns(s,"body",o):s!=null&&o.push({name:"body",in:"body",value:s});for(let i of t?.replacements||[])i?.target&&o.push({name:`body ${i.target}`,in:"body",value:i.value});for(let i of r)for(let[a,l]of Object.entries(i.values||{}))o.push({name:a,in:"security",value:l,scheme:i.label});return o.map(i=>{let a=xt(i.value).filter(p=>p.kind==="step"),l=Ls(i.value);return i.in==="security"&&l.kind==="value"&&(l={kind:"value",text:"\u2022\u2022\u2022\u2022\u2022\u2022"}),{...i,source:l,fromSteps:[...new Set(a.map(p=>p.stepId))],fromOutputs:a.filter(p=>p.name).map(p=>({stepId:p.stepId,name:p.name}))}})}var Sc=e=>e.length>1?`${e.slice(0,-1).join(", ")} and ${e.at(-1)}`:e[0];function qs(e,t,r,n){let o=e.find(s=>s.from===t&&s.to===r);o?o.labels.includes(n)||o.labels.push(n):e.push({from:t,to:r,labels:[n]})}function Fs(e,t,r={}){let n=Array.isArray(e?.workflows)?e.workflows:[],o=t?n.find(m=>m?.workflowId===t):n[0];if(!o)return null;let s=Array.isArray(o.steps)?o.steps:[],i=new Set(s.map(m=>m?.stepId).filter(Boolean)),a=er(e,o.successActions,"successActions","success",!0),l=er(e,o.failureActions,"failureActions","failure",!0),p=[],c=m=>{let f=tn(m);if(!f)return null;let b=(e.sourceDescriptions||[]).find(x=>x?.name===f.source)?.url,$=typeof b=="string"?b.split(/[?#]/)[0].split("/").pop():"";return{source:f.source,file:$||f.source,workflowId:f.workflowId}},u=s.map(m=>{var f;let b=er(e,m.onSuccess,"successActions","success",!1),$=er(e,m.onFailure,"failureActions","failure",!1),x=m.workflowId?null:_s(m),S=m.workflowId||x?null:Ps(m,r.sources),R=Rs(o,m),k=xt([x?.url,m.parameters,m.requestBody,R.map(A=>A.values)]);for(let A of k)A.kind==="step"&&A.name&&A.stepId!==m.stepId&&i.has(A.stepId)&&qs(p,A.stepId,m.stepId,A.name);let E=$c(m.successCriteria),T=(function(A,C){return(Array.isArray(C)?C:[]).map(j=>Re(A,j,"parameters")).filter(j=>j&&j.name).map(j=>({name:j.name,in:j.in||"",value:j.value}))})(e,m.parameters),w=R.map(A=>({schemeName:A.schemeName||"",label:A.scheme?Zr(A.scheme):A.schemeName||"",inherited:A.inherited,values:A.values})),O=m.workflowId?c(String(m.workflowId)):null;return{stepId:m.stepId||"",description:m.description||"",kind:m.workflowId?"workflow":x?"external":"operation",workflowId:m.workflowId||"",workflowLabel:O?`${O.file} \u203A ${O.workflowId}`:m.workflowId||"",calledDocument:O,operationRef:m.operationId||m.operationPath||x?.url||"",operation:S,external:x,inputs:k.filter(A=>A.kind==="input").map(A=>A.name),outputs:Object.keys(m.outputs||{}),outputExprs:Object.entries(m.outputs||{}).map(([A,C])=>({name:A,expr:C})),parameters:T,requestBody:m.requestBody||null,mockStatusCode:(f=m["x-mock-server-status-code"],Array.isArray(f)?f.map(String).join(","):typeof f=="number"||typeof f=="string"?String(f).trim():""),security:w,bindings:xc(T,m.requestBody,w,x),criteria:E,successCriteria:E.length,actions:[...Ms(pt(b,a)),...Ms(pt($,l))]}}),d=(function(m,f){let b=typeof f?.$ref=="string"&&f.$ref.match(/^#\/components\/inputs\/(.+)$/),$=b?m?.components?.inputs?.[b[1]]:f,x=new Set(Array.isArray($?.required)?$.required:[]);return Object.entries($?.properties||{}).map(([S,R])=>({name:S,type:R?.type?[].concat(R.type).join(" | "):R?.enum?"enum":"",format:R?.format||"",required:x.has(S),default:R?.default,enum:Array.isArray(R?.enum)?R.enum:void 0,description:R?.description||""}))})(e,o.inputs),g=Object.entries(o.outputs||{}).map(([m,f])=>{let b=xt(f).find($=>$.kind==="step");return b&&i.has(b.stepId)&&qs(p,b.stepId,"outputs",m),{name:m,stepId:b?.stepId||"",output:b?.name||"",source:Ls(f),expr:typeof f=="string"?f:JSON.stringify(f)}}),h=new Map,y=(m,f)=>{m&&f&&h.set(m,(h.get(m)||new Set).add(f))};for(let m of u)for(let f of m.bindings)for(let b of f.fromOutputs)y(b.stepId,b.name);for(let m of g)y(m.stepId,m.output);for(let m of u){let f=h.get(m.stepId)||new Set;m.usedOutputs=m.outputExprs.filter(b=>f.has(b.name))}return{workflowId:o.workflowId||"",summary:o.summary||"",description:o.description||"",inputs:d.map(m=>m.name),inputDetails:d,sources:(Array.isArray(e?.sourceDescriptions)?e.sourceDescriptions:[]).filter(m=>m&&typeof m.name=="string").map(m=>({name:m.name,type:m.type||"openapi",url:m.url||""})),workflowActions:[...a,...l],operationsKnown:!!r.sources?.size,outputs:g,steps:u,dataEdges:p,warnings:(function(m,f){let b=[];return m.forEach(($,x)=>{for(let S of["success","failure"]){let R=$.actions.filter(A=>A.outcome===S),k=R.filter(A=>A.shadowed);if(!k.length)continue;let E=R.find(A=>!A.conditional),T=k.map(A=>A.name||`an unnamed ${A.type}`),w=k.every(A=>A.inherited)?"the workflow's ":"",O=k.length>1?"never run":"never runs";b.push({level:"warning",path:`workflows[${f}].steps[${x}].${S==="failure"?"onFailure":"onSuccess"}`,message:`${$.stepId}: ${w}${Sc(T)} ${O}, because ${E?.name||"an action"} has no criteria and always matches first`})}}),b})(u,n.indexOf(o))}}var Ac=30,Bs={running:"var(--primary)",passed:"var(--green)",failed:"var(--destructive)"},xe=e=>String(Math.round(e*100)/100),Ic=e=>String(e).replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),Cc=e=>e.replace(/&/g,"&amp;").replace(/</g,"&lt;");function Ds(e){let t=0;for(let r=1;r<e.length;r++)t+=Math.hypot(e[r][0]-e[r-1][0],e[r][1]-e[r-1][1]);return t}function Ec(e,t,r={}){let n=`${r.idPrefix||"rf"}-anim`,o=r.speed>0?r.speed:1,s=fo(e);if(!s.length)return{markup:"",extraHeight:0};let i=v=>v.line==="seq"?t.seq[v.from]:(t.lines[v.from]||[])[v.line],a=(v,M)=>{let z=t.boxes[v];return z?[z.x+z.w/2,z.y+(M==="bottom"?z.h:0)]:null},l=v=>a(v,"top"),p=0;for(let v of s){let M=po(v,v.kind==="line"?Ds(i(v)||[]):0);v.start=p,v.duration=M/o/(v.fast?6:1),p+=v.duration}let c=p,u=v=>`${xe(v/c*100)}%`,d=[],g=[0,0],h=(v,M,z)=>{M&&(g=M),d.push({ms:v,p:g,opacity:M?z:0})},y={},m=[],f={},b=[],$=new Map,x=(v,M,z)=>{let F=$.get(v);F&&(F.to=M),$.delete(v),z&&(m.push(z),$.set(v,Object.assign(z,{from:M,to:c})))},S=[],R=(v,M)=>{if(v.clear){for(let z of Object.values(y))z.push({ms:M,state:""});for(let z of $.keys())x(z,M,null);for(let z of S.splice(0))z.to=M}if(v.variant){let{index:z,count:F,caption:q}=v.variant;b.push({text:`${z+1}/${F} ${q}`,from:M,variant:v.variant})}if(v.mark){let[z,F]=v.mark;(y[z]||=[{ms:0,state:""}]).push({ms:M,state:F})}if(v.chip&&x(v.chip.key,M,{...v.chip}),v.start&&x("start",M,{key:"inputs",...Ln(v.start),spin:!1}),v.lit){let z={from:M,to:c};(f[v.lit]||=[]).push(z),S.push(z)}if(v.end&&l(v.end.box)){let{box:z,chip:F}=v.end;x("end",M,{key:z,...F,at:l(z),cls:"rf-anim-end"})}if(v.note){let z=b.findLast(q=>q.variant)?.variant,F=z?`${z.index+1}/${z.count} ${z.caption} \xB7 ${v.note}`:v.note;b.push({text:F,from:M})}},k=!!t.boxes.outputs;for(let v of s){let M=v.start+v.duration,z=ho(v,s,k);R(z.begin,v.start);let F=z.dot?.line?i(v):null;if(F){let q=Ds(F)||1,X=0;F.forEach((ee,ae)=>{ae&&(X+=Math.hypot(ee[0]-F[ae-1][0],ee[1]-F[ae-1][1])),h(v.start+X/q*v.duration,ee,1)})}else{let q=z.dot?.box?a(z.dot.box,z.dot.edge):null;h(v.start,q,+!z.dot?.hidden),h(M,q,+!z.dot?.hidden)}R(z.finish,M),v.kind==="end"&&(s.some(q=>q.kind==="variant"&&q.index===v.variant+1)||b.push({text:"",from:M}))}R({clear:!0},c);let E=[],T=[],w=(v,M)=>`animation:${v} ${xe(c/1e3)}s ${M} infinite`,O=0;for(let[v,M]of Object.entries(y)){let z=t.boxes[v];if(!z)continue;let F=`${n}-${O++}`,q=M.map(({ms:X,state:ee})=>`${u(X)}{opacity:${+!!ee};stroke:${Bs[ee]||Bs.running}}`);E.push(`@keyframes ${F}{${q.join("")}}`),T.push(`<rect class="rf-anim-ring" x="${xe(z.x-2)}" y="${xe(z.y-2)}" width="${xe(z.w+4)}" height="${xe(z.h+4)}" rx="10" fill="none" stroke-width="2.5" opacity="0" style="${w(F,"step-end")}"/>`)}for(let v of m){let M=t.boxes[v.key];if(!M||v.to<=v.from)continue;let z=`${n}-${O++}`;E.push(`@keyframes ${z}{0%{opacity:0}${u(v.from)}{opacity:1}${u(v.to)}{opacity:0}}`),T.push(`<g opacity="0" style="${w(z,"step-end")}">${Mt(M,v.state,v.text,{spin:v.spin,cls:v.cls,at:v.at&&{x:v.at[0],y:v.at[1]}})}</g>`)}let A=`svg:has(>g.${n}-layer)`,C=[`${A} :is(.rf-seq,.rf-goto){opacity:.35}`];for(let[v,M]of Object.entries(f)){let z=`${n}-${O++}`,F=M.flatMap(q=>[`${u(q.from)}{opacity:1;stroke-width:2.25px}`,`${u(q.to)}{opacity:.35;stroke-width:1.5px}`]);E.push(`@keyframes ${z}{0%{opacity:.35}${F.join("")}}`),C.push(`${A} path[data-line="${v.replace(/["\\]/g,"\\$&")}"]{${w(z,"step-end")}}`)}let j=b.filter((v,M)=>v.text&&b[M+1]?.from!==v.from),U=j.length?Ac:0;for(let v of j){let M=b.find(F=>F.from>v.from),z=`${n}-${O++}`;E.push(`@keyframes ${z}{0%{opacity:0}${u(v.from)}{opacity:1}${M?`${u(M.from)}{opacity:0}`:""}}`),T.push(`<text class="rf-anim-caption" x="${xe(t.boxes.inputs?.x??16)}" y="${xe(t.height+16)}" opacity="0" style="${w(z,"step-end")}">${Ic(v.text)}</text>`)}let _=`${n}-dot`,N=-1,I=d.map(({ms:v,p:M,opacity:z})=>{let F=Math.max(Math.round(v/c*1e4)/100,N+.01);return N=F,`${xe(F)}%{transform:translate(${xe(M[0])}px,${xe(M[1])}px);opacity:${z}}`});return E.push(`@keyframes ${_}{${I.join("")}}`),T.push(`<circle class="rf-anim-dot" r="6" opacity="0" style="${w(_,"linear")}"/>`),{markup:`<g class="rf-anim ${n}-layer" aria-hidden="true"><style>${Cc([".rf-anim-dot{fill:var(--primary)}",Nn,".rf-anim-caption{fill:var(--muted-foreground);font-size:13px}","@media (prefers-reduced-motion:reduce){.rf-anim *{animation:none!important}}",`@media (prefers-reduced-motion:no-preference){${C.join("")}}`,...E].join(""))}</style>${T.join("")}</g>`,extraHeight:U}}var Oc=360,Rc=240,jc=560,G=16,tr=18,Hs=52,Ws=40,Ks=20,rr=16,Vs=30,Tc=18,Js=10,Zs=10,ce=7.2,oe=7.4,ye=6.4,Gs=8,Qs=5;function ne(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Ie(e,t){let r=String(e??"");return t<2?"":r.length<=t?r:`${r.slice(0,t-1)}\u2026`}function ve(e,t){return Math.ceil(String(e).length*t)}var J=(e,t,r,n={})=>({text:String(e),cls:t,w:r,...n});function rn(e){let t=0;return{starts:e.parts.map(r=>{t=r.x===void 0?t+(r.dx||0):r.x;let n=t;return t+=ve(r.text,r.w),n}),end:t}}var Ys=e=>e.tag?ve(e.tag,e.tagW||ye)+16:0;function _c(e,t){let{starts:r}=rn(e),n=e.parts.at(-1);if(!n)return;let o=t-G-Ys(e)-r.at(-1);n.text=Ie(n.text,Math.floor(o/n.w))}var Xs=(e,t,r,n,o="")=>`<rect${o?` class="${o}"`:""} x="${e}" y="${t}" width="${r}" height="${n}" rx="3"/>`;function ei(e,t,r,n,o=!1){let s=o&&e.fromStep,i=e.fromStep?` data-from-step="${ne(e.fromStep)}"`:"",a=s?"rf-row rf-jump":"rf-row",{starts:l}=rn(e),p=e.parts.map((g,h)=>g.pill?Xs(t+l[h]-Qs,n-12,ve(g.text,g.w)+10,16,g.pill):"").join(""),c=e.parts.map(g=>{let h=g.x===void 0?g.dx?` dx="${g.dx}"`:"":` x="${t+g.x}"`;return`<tspan class="${g.cls}"${h}>${ne(g.text)}</tspan>`}).join(""),u=e.tag?`<text class="${e.tagCls||"rf-tag"}${s?" rf-jump":""}" x="${t+r-G}" y="${n}" text-anchor="end"${i}${s?` tabindex="0" role="link" aria-label="${ne(`Go to step ${e.fromStep}`)}"`:""}>${ne(e.tag)}</text>`:"",d=e.tip?`<title>${ne(e.tip)}</title>`:"";return`${e.rule?`<path class="rf-sep" d="M${t} ${n-13}H${t+r}"/>`:""}${p}<text class="${a}" y="${n}"${i}${s&&e.focusable?` tabindex="0" role="link" aria-label="${ne(`Go to step ${e.fromStep}`)}"`:""}>${d}${c}</text>${u}`}var zc={input:"input",step:"from",value:"const",expression:"expr"},nn=2*oe,Pc=6*oe;function ti(e,t,{fromKeyword:r=!0}={}){let n=J(zc[e.kind],`rf-kw rf-kw-${e.kind}`,oe,{x:t+nn}),o=t+nn+Pc;return e.kind==="step"?[J("\u2190","rf-from-arrow",ce,{x:t}),...r?[n]:[],J(e.stepId,"rf-step-name",oe,{x:r?o:t+nn}),J(`.${e.name}`,"rf-bind-val",oe)]:[n,J(e.text,"rf-bind-val",oe,{x:o})]}function Uc(e){if(!e.usedOutputs.length)return[];let t=Math.min(24,Math.max(4,...e.usedOutputs.map(s=>s.name.length))),r=G+t*oe+12,n=[{parts:[J("Outputs","rf-sec-title",ye,{x:G})]},...e.usedOutputs.map(s=>({tip:typeof s.expr=="string"?s.expr:JSON.stringify(s.expr),parts:[J(Ie(s.name,t),"rf-bind-name",oe,{x:G}),J((function(i){let a=typeof i=="string"?i:JSON.stringify(i),l=a.match(/^\$response\.(body|header)(?:#(.*)|\.(.+))?$/);return l?`response ${l[1]}${l[2]||l[3]?` ${l[2]||l[3]}`:""}`:a==="$statusCode"?"status code":a})(s.expr),"rf-out-from",oe,{x:r})]}))],o=e.outputExprs.length-e.usedOutputs.length;return o&&n.push({parts:[J(`+${o} unused`,"rf-more",ye,{x:G})]}),n}function Mc(e){return e.criteria.length?[{parts:[J("Checks","rf-sec-title",ye,{x:G})]},...e.criteria.map(t=>({parts:[...t.type==="simple"?[]:[J(`${t.type}${t.context?` on ${t.context}`:""}:`,"rf-check-type",oe,{x:G})],J(t.condition,"rf-check",oe,t.type==="simple"?{x:G}:{dx:8})]}))]:[]}function ri(e,t){return e.actions.filter(r=>r.outcome===t&&!r.shadowed).map((r,n)=>({a:r,d:oo(r,e.criteria.length,n)}))}function nr(e,t,r){return e.type==="goto"?e.stepId&&r.has(e.stepId)?e.stepId:"":e.type==="retry"&&(!e.stepId||r.has(e.stepId))?e.stepId||t.stepId:""}var Lc=20,Nc=6,Se=e=>String(Math.round(e*100)/100);function qc(e){let t=e.filter((o,s)=>s===0||o[0]!==e[s-1][0]||o[1]!==e[s-1][1]),r=`M${Se(t[0][0])} ${Se(t[0][1])}`;for(let o=1;o<t.length-1;o++){let[s,i]=t[o-1],[a,l]=t[o],[p,c]=t[o+1],u=Math.hypot(a-s,l-i),d=Math.hypot(p-a,c-l),g=Math.min(Nc,u/2,d/2),h=a-(a-s)/u*g,y=l-(l-i)/u*g,m=a+(p-a)/d*g,f=l+(c-l)/d*g;r+=`L${Se(h)} ${Se(y)}Q${Se(a)} ${Se(l)} ${Se(m)} ${Se(f)}`}let n=t.at(-1);return`${r}L${Se(n[0])} ${Se(n[1])}`}function Fc(e,t){return["success","failure"].flatMap(r=>ri(e,r).filter(({a:n})=>nr(n,e,t)).map(({a:n,d:o})=>({action:n,target:nr(n,e,t),kind:n.type==="retry"?"retry":r,label:Ie(n.type==="retry"?`retry${n.retryLimit?` ${n.retryLimit}\xD7`:""}${n.retryAfter?` @ ${n.retryAfter}s`:""}`:o.name||o.does,Lc),tip:`${o.when} \u2192 ${o.does}${o.name?` (${o.name})`:""}${o.tag?", inherited from the workflow":""}`})))}function Bc(e,t){return ni(e,t).map(r=>{let n=r.filter(s=>s.action);if(!n.length)return[];if(n.length>1)return[r[0],...n];let o=r[0].parts.map(s=>({...s,text:s.text.replace(/ · first match runs$|^· first match runs$/,"")})).filter(s=>s.text);return[{...r[0],parts:o},...n]})}function ni(e,t){return["success","failure"].map(r=>{let n=ri(e,r),o=e.successCriteria,s=o>1?{success:"if all checks pass",failure:"if any check fails"}[r]:o===1?{success:"if the check passes",failure:"if the check fails"}[r]:"",i=d=>({parts:[J(`On ${r}`,"rf-sec-title",ye,{x:G}),...d.length?[J(`\xB7 ${d.join(" \xB7 ")}`,"rf-sec-note",ye,{dx:6})]:[]]});if(!n.length)return r==="success"?[]:[i(s?[s]:[]),{tip:"No failure action: the workflow ends",parts:[J("END","rf-end rf-failure rf-default",Gs,{x:21,pill:"rf-end-pill rf-failure rf-default"}),J("(default)","rf-act-name",ce,{dx:13})]}];let a=n.map(({a:d})=>d),l=n.map(({a:d,d:g},h)=>!(d.criteria||[]).length&&h===0?"":g.when),p=n.map(({d})=>d),c=Math.min(34,Math.max(...l.map(d=>d.length))),u=c?G+c*ce+12:G;return[i([s,n.length>1?"first match runs":""].filter(Boolean)),...a.map((d,g)=>{let h=l[g]?[J(Ie(l[g],c),"rf-act-when",ce,{x:G})]:[],y=`rf-act-arrow rf-${d.type==="retry"?"retry":r}`,m=l[g]?[J("\u2192 ",y,ce,{x:u})]:[],f=m.length?{}:{x:u};if(d.type==="goto"&&nr(d,e,t))return{action:d,tag:p[g].tag,tagCls:"rf-tag rf-inherited",parts:[...h,...m,J("goto ","rf-act-then",ce,f),J(d.stepId,"rf-step-name",ce)]};let b=d.type==="end"?[...m.length?[J("\u2192",y,ce,{x:u})]:[],J("END",`rf-end rf-${r}`,Gs,{x:u+(m.length?ve("\u2192",ce)+8:0)+Qs,pill:`rf-end-pill rf-${r}`})]:[...m,J(p[g].does,"rf-act-then",ce,f)];return{...d.type==="retry"&&nr(d,e,t)?{action:d}:{},tag:p[g].tag,tagCls:"rf-tag rf-inherited",parts:[...h,...b,...p[g].name?[J(`(${p[g].name})`,"rf-act-name",ce,{dx:d.type==="end"?13:8})]:[]]}})]}).filter(r=>r.length)}function oi(e){let t=Math.min(22,Math.max(4,...e.inputDetails.map(o=>o.name.length))),r=G+t*ce+16,n=[];for(let o of e.inputDetails){let s=[J(Ie(o.name,t),"rf-in-name",ce,{x:G})],i=o.enum?.length?o.type.replace("string","enum"):o.type,a=i?`${i}${o.format?` (${o.format})`:""}`:"any";if(s.push(J(a,"rf-in-type",oe,{x:r})),o.required&&s.push(J("required","rf-req",ye,{dx:8})),o.default!==void 0){let c=typeof o.default=="string"?o.default:JSON.stringify(o.default);s.push(J(`= ${c}`,"rf-in-default",oe,{dx:8}))}let l=(o.enum||[]).map(c=>typeof c=="string"?c:JSON.stringify(c)),p=l.length?`One of: ${l.join(", ")}`:"";n.push({parts:s,tip:[o.description,p].filter(Boolean).join(`
`)})}return n}var si=[["url","URL"],["security","Security"],["path","Path params"],["query","Query params"],["header","Header params"],["cookie","Cookie params"],["","Parameters"],["body","Request body"]],Dc=e=>e.source.kind==="input"||e.source.kind==="step"||e.source.kind==="expression"&&/\$(inputs|steps)\./.test(e.source.text);function ii(e,{compact:t=!1}={}){let r=t?e.bindings.filter(Dc):e.bindings,n=e.bindings.length-r.length,o=r.slice(0,Zs).map(c=>{var u;return{...c,label:c.in==="body"?(u=c.name)==="body"?"payload":u.startsWith("body.")||u.startsWith("body ")?u.slice(5):u:c.name,group:si.some(([d])=>d===c.in)?c.in:""}}),s=n?{parts:[J(`+${n} const value${n>1?"s":""} in the expanded view`,"rf-more",ye,{x:G})]}:null;if(!o.length)return s?[[s]]:[];let i=Math.min(18,Math.max(4,...o.map(c=>c.label.length))),a=G+i*oe+12,l=si.map(([c,u])=>{let d=o.filter(h=>h.group===c);if(!d.length)return[];let g=c==="body"?e.requestBody?.contentType:c==="security"?[...new Set(d.map(h=>h.scheme).filter(Boolean))].join(", "):"";return[{parts:[J(u,"rf-sec-title",ye,{x:G}),...g?[J(`(${g})`,"rf-sec-note",ye,{dx:6})]:[]]},...d.map(h=>({fromStep:h.fromSteps[0],parts:[J(Ie(h.label,i),"rf-bind-name",oe,{x:G}),...ti(h.source,a)]}))]}).filter(c=>c.length),p=r.slice(Zs);return p.length&&l.at(-1).push({parts:[J(`+${p.length} more in the step details`,"rf-more",ye,{x:G})]}),s&&l.at(-1).push(s),l}var ai=e=>String(e).replace(/^https?:\/\//,""),li=70;function Hc(e,t={}){if(!e)return{svg:"",legend:[],width:0};let{idPrefix:r="rf",interactive:n=!1,stepClasses:o={},stepBadges:s={},minScale:i=0}=t,a=["compact","minimal"].includes(t.view)?t.view:"expanded",l=a==="expanded",p=a==="minimal",c=new Set,u=[],d=t.showSources===!1?[]:(function(I){let v=I.sources||[],M=Math.min(22,Math.max(4,...v.map(F=>F.name.length))),z=G+M*ce+16;return v.map(F=>({tip:`${F.name}: ${F.type} source at ${F.url}`,parts:[J(Ie(F.name,M),"rf-in-name",ce,{x:G}),J(F.type,"rf-src-type",oe,{x:z}),J(F.url,"rf-src-url",oe,{dx:8})]}))})(e);if(d.length){let I=oi(e),v=[...d];I.length&&(v.push({rule:!0,parts:[J("Inputs","rf-io-title",ye,{x:G})]}),v.push(...I)),u.push({key:"inputs",kind:"io",title:"API sources",rows:v})}else e.inputs.length?u.push({key:"inputs",kind:"io",title:"Inputs",rows:oi(e)}):(t.startBox??t.animate)&&u.push({key:"inputs",kind:"io",title:"No inputs",rows:[]});let g=new Set(e.steps.map(I=>I.stepId));for(let I of e.steps){let v=l?[...ii(I),Mc(I),...ni(I,g),Uc(I)]:p?[]:[...ii(I,{compact:!0}),...Bc(I,g)];u.push({key:I.stepId,kind:"step",step:I,lines:Fc(I,g),sections:v.filter(M=>M.length)})}e.outputs.length&&u.push({key:"outputs",kind:"io",title:"Outputs",rows:(function(I){let v=new Map;for(let q of I.outputs){let X=q.source||{kind:"expression",text:q.expr},ee=q.stepId?`step:${q.stepId}`:`kind:${X.kind}`;v.has(ee)||v.set(ee,{stepId:q.stepId,items:[]}),v.get(ee).items.push({...q,source:X})}let M=[...v.values()].sort((q,X)=>+!q.stepId-+!X.stepId),z=Math.min(22,Math.max(4,...I.outputs.map(q=>q.name.length))),F=G+z*ce+12;return M.flatMap((q,X)=>q.items.map((ee,ae)=>({fromStep:q.stepId,focusable:!!q.stepId,rule:X>0&&ae===0,parts:[J(Ie(ee.name,z),"rf-out-name",ce,{x:G}),...ti(ee.source,F,{fromKeyword:!1})]})))})(e)});let h=new Map(u.map((I,v)=>[I.key,v])),y=I=>I.kind==="io"?I.rows:I.sections.flat(),m=u.flatMap(I=>[...y(I).map(v=>rn(v).end+Ys(v)+G),I.kind==="step"?(function(v){let M=v.operation||v.external,z=M?ve(M.method,oe)+8+ve(M.path??ai(M.url),oe)+(v.external?li:0):ve(v.workflowLabel||v.workflowId||v.operationRef,oe)+90;return Math.max(ve(v.stepId,ce)+90,z)+32})(I.step):0]),f=Math.min(jc,Math.max(p?Rc:Oc,...m));for(let I of u)for(let v of y(I))_c(v,f);let b=Math.floor((f-32)/ce);for(let I of u){if(I.kind==="io"){I.room=I.key==="inputs"&&t.startControls?14:0,I.rows.forEach((M,z)=>M.by=40+I.room+z*tr),I.h=34+I.room+I.rows.length*tr;continue}let v=Hs;I.separators=[];for(let M of I.sections){let z=v+6;I.separators.push(z),M.forEach((F,q)=>F.by=z+18+q*tr),v=z+18+(M.length-1)*tr+6}I.h=l?Math.max(60,v+8,Hs+I.lines.length*Js+12):Math.max(60,v+8,Vs+I.lines.length*8+4)}let $=[];u.forEach((I,v)=>{if(I.kind!=="step")return;let M=y(I),z=I.lines.filter(F=>!M.some(q=>q.action===F.action));I.lines.forEach((F,q)=>{let X=h.get(F.target);if(X===void 0)return;let ee=M.find(he=>he.action===F.action),ae=Vs+q*8+4;if(ee)ae=ee.by;else if(l)ae=I.h-12-(z.length-1-z.indexOf(F))*Js;else if(X===v){let he=I.lines.filter(K=>h.get(K.target)===v);ae=I.h-10-(he.length-1-he.indexOf(F))*8}let me=[Math.min(v,X),Math.max(v,X)+.5];$.push({...F,by:ae,from:v,to:X,span:me})})});let x=(function(I){let v=[],M=[...I].sort((z,F)=>z.span[1]-z.span[0]-(F.span[1]-F.span[0]));for(let z of M){let F=0;for(;(v[F]||[]).some(q=>z.span[0]<q.span[1]&&q.span[0]<z.span[1]);)F++;(v[F]||=[]).push(z),z.lane=F}return v.length})($),S=Math.max(0,...$.map(I=>ve(I.label,ye)+14)),R=rr+Math.max(x?(x-1)*Ks+S+12:0,t.gutter||0),k=R+f,E=k+rr,T=rr;for(let I of u)I.y=T,I.cy=T+I.h/2,T+=I.h+Ws;let w=T-Ws+rr,O={boxes:{},seq:{},lines:{},width:E,height:w};for(let I of u)O.boxes[I.key]={x:R,y:I.y,w:f,h:I.h};let A=[],C=(I,v)=>`<marker id="${r}-${I}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="${v}"/></marker>`;A.push(`<svg xmlns="http://www.w3.org/2000/svg" class="rf-svg rf-${a}" viewBox="0 0 ${E} ${w}" width="${E}" height="${w}"${i>0?` style="min-width:${Se(E*Math.min(i,1))}px"`:""} role="group" aria-label="${ne(`Workflow ${e.workflowId}`)}">`,`<defs>${C("seq","rf-head-seq")}${["success","failure","retry"].map(I=>C(I,`rf-head rf-${I}`)).join("")}</defs>`);let j=I=>I.kind==="step"&&I.step.actions.some(v=>v.outcome==="success"&&!v.conditional&&(v.type==="end"||v.type==="goto"));for(let I=0;I+1<u.length;I++){if(u[I+1].kind==="step"&&j(u[I]))continue;let v=R+f/2;c.add("seq"),O.seq[u[I].key]=[[v,u[I].y+u[I].h],[v,u[I+1].y-2]],A.push(`<path class="rf-seq" data-line="${ne(u[I].key)}:seq" d="M${v} ${u[I].y+u[I].h}V${u[I+1].y-2}" marker-end="url(#${r}-seq)"/>`)}let U=[],_=[];for(let I of $){let v=u[I.from],M=u[I.to],z=R-12-S/2-I.lane*Ks,F=v.y+I.by-4;_.push(`<circle class="rf-line-start rf-${I.kind}" data-from-step="${ne(v.key)}" cx="${R+6}" cy="${F}" r="4"/>`);let q=M.y+Tc/2;c.add(I.kind);let X=O.lines[v.key]||=[];X.push([[R,F],[z,F],[z,q],[R-2,q]]),A.push(`<path class="rf-goto rf-${I.kind}" data-from-step="${ne(v.key)}" d="${qc([[R,F],[z,F],[z,q],[R-2,q]])}" marker-end="url(#${r}-${I.kind})" data-line="${ne(v.key)}:${X.length-1}"/>`);let ee=ve(I.label,ye)+14,ae=z,me=(F+q)/2-9;for(;U.some(he=>ae-ee/2<he.x+he.w&&he.x<ae+ee/2&&me<he.y+20&&he.y<me+20);)me+=20;U.push({x:ae-ee/2,y:me,w:ee}),A.push(`<g class="rf-goto-label rf-${I.kind}"><title>${ne(I.tip)}</title>${Xs(ae-ee/2,me,ee,18)}<text x="${ae}" y="${me+13}" text-anchor="middle">${ne(I.label)}</text></g>`)}for(let I of u){if(I.kind==="io"){A.push(`<g class="rf-node rf-io rf-${I.key}"><rect class="rf-box" x="${R}" y="${I.y}" width="${f}" height="${I.h}" rx="8"/>`,`<text class="rf-io-title" x="${R+G}" y="${I.y+20+Math.min(4,I.room)}">${I.title}</text>`,...I.rows.map(W=>ei(W,R,f,I.y+W.by,n)),"</g>");continue}let v=I.step,M=v.operation,z=n&&(M||v.kind==="workflow"),F=[],q=(W,le,be=W)=>{let Ct=Ie(W,le);return Ct!==String(W??"")&&F.push(be),Ct},X;if(v.kind==="workflow"){let W=v.workflowLabel||v.workflowId;X=`<text class="rf-sub" x="${R+G}" y="${I.y+44}">workflow \u25B8 ${ne(q(W,b-11,`workflow \u25B8 ${W}`))}</text>`}else if(v.external){let W=v.external,le=(W.method||"?").toUpperCase(),be=ve(le,oe)+8,Ct=Math.floor((f-32-be-li)/oe);X=`<text class="rf-method rf-method-${ne(W.method)}" x="${R+G}" y="${I.y+44}">${ne(le)}</text><text class="rf-path rf-url" x="${R+G+be}" y="${I.y+44}"><title>${ne(W.url)}</title>${ne(Ie(ai(W.url),Ct))}</text><text class="rf-tag rf-external" x="${k-12}" y="${I.y+44}" text-anchor="end">external</text>`}else if(M){let W=M.method.toUpperCase(),le=ve(W,oe)+8,be=Math.floor((f-32-le)/oe);X=`<text class="rf-method rf-method-${M.method}" x="${R+G}" y="${I.y+44}">${W}</text><text class="rf-path" x="${R+G+le}" y="${I.y+44}">${ne(q(M.path,be,`${W} ${M.path}`))}</text>`}else{let W=e.operationsKnown?" (not found)":"";X=`<text class="rf-sub rf-unresolved" x="${R+G}" y="${I.y+44}">${ne(q(v.operationRef,b-W.length))}${W}</text>`}let ee=s[v.stepId]||"",ae=q(v.stepId,b-10-(ee?ee.length+3:0)),me=[...F.reverse(),v.description,M?.summary,v.inputs.length?`Inputs: ${v.inputs.join(", ")}`:"",v.outputs.length?`Outputs: ${v.outputs.join(", ")}`:""].filter(Boolean).join(`
`),he=M?`${v.stepId}: ${M.method.toUpperCase()} ${M.path}`:v.stepId,K=v.external?"rf-step-external":"",Z=[v.successCriteria&&a==="compact"?`${v.successCriteria} check${v.successCriteria>1?"s":""}`:"",ee].filter(Boolean).join(" \xB7 "),Ze=z?` tabindex="0" role="button" aria-label="${ne(he)}"`:"";A.push(`<g class="${["rf-node rf-step",K,z?"rf-clickable":"",...o[v.stepId]||[]].filter(Boolean).join(" ")}" data-step-id="${ne(v.stepId)}"${Ze}>`,me?`<title>${ne(me)}</title>`:"",`<rect class="rf-box" x="${R}" y="${I.y}" width="${f}" height="${I.h}" rx="8"/>`,`<text class="rf-title" x="${R+G}" y="${I.y+24}">${ne(ae)}</text>`,X,Z?`<text class="rf-criteria" x="${k-12}" y="${I.y+24}" text-anchor="end">${ne(Z)}</text>`:"",...(I.separators||[]).map(W=>`<path class="rf-sep" d="M${R} ${I.y+W}H${k}"/>`),...I.sections.flat().map(W=>ei(W,R,f,I.y+W.by,n)),"</g>")}if(A.push(..._),t.animate){let I=Ec(Cr(e,t.animate,t.animateOptions),O,{idPrefix:r,speed:t.animateSpeed});if(A.push(I.markup),I.extraHeight){let v=w+I.extraHeight;A[0]=A[0].replace(`viewBox="0 0 ${E} ${w}" width="${E}" height="${w}"`,`viewBox="0 0 ${E} ${v}" width="${E}" height="${v}"`)}}A.push("</svg>");let N=["seq","success","failure","retry"].filter(I=>c.has(I));return{svg:A.join(""),legend:N,width:E}}var Wc=new Set(["authorization","cookie","set-cookie","x-api-key","api-key","apikey","api_key","user-agent","host","content-length","accept","accept-encoding","connection"]);function Ke(e,t="tool"){return String(e??"").replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/[^a-zA-Z0-9_]/g,"_").replace(/_+/g,"_").replace(/^_|_$/g,"").toLowerCase()||t}function Ve(e,t=300){if(!e||typeof e!="string")return"";let r=e.replace(/<[^>]*>/g,"").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[`*_~#<>]/g,"").replace(/\s+/g," ").trim();return r.length<=t?r:r.slice(0,t-3)+"..."}function Kc(e,t,r){return Ke(e,"")||Ke(`${t}_${String(r||"").split("/").filter(Boolean).map(n=>n.startsWith("{")&&n.endsWith("}")?`by_${n.slice(1,-1)}`:n).join("_")}`)}function ci(e,t){let r=64-t.length-1;return`${e.slice(0,r).replace(/_+$/,"")}_${t}`}function Vc(e,t=""){let r=e.map(a=>`${t}${a.name}`),n=r.map(a=>a.length>64?ci(a,Nt(a)):a),o=new Map;for(let a of n)o.set(a,(o.get(a)||0)+1);let s=new Set(n.filter(a=>o.get(a)===1)),i=n.map((a,l)=>l).filter(a=>o.get(n[a])>1).sort((a,l)=>e[a].key<e[l].key?-1:+(e[a].key>e[l].key));for(let a of i){let l;for(let p=0;l===void 0||s.has(l);p++)l=ci(r[a],Nt(p?`${e[a].key}#${p}`:e[a].key));s.add(l),n[a]=l}return n}function ui(e){let t=e.map(r=>String(r).toLowerCase());return t.some(r=>["put","patch","delete"].includes(r))?{destructiveHint:!0}:t.every(r=>["get","head","options"].includes(r))?{destructiveHint:!1}:{}}function pi(e){let t={};for(let[n,o]of Object.entries(kr(e))){let s=Ke(n,"credential").replace(/_/g,"-");for(let i of o)t[i]=`your-${s}${o.length>1?`-${i.slice(i.lastIndexOf("_")+1).toLowerCase()}`:""}`}let r=qt(e);for(let[n,o]of Object.entries(e?.sources||{}))o?.baseUrl||(t[r[n]]="https://api.example.com");return t}function di(e,t={}){let r=Ke(e,"api_mcp_server"),n={...t.env},o={mcpServers:{[r]:{command:"npx",args:["-y","tsx",t.serverPath||`/absolute/path/to/${r.replace(/_/g,"-")}/server.ts`],env:n}}};return{claudeDesktopConfig:JSON.stringify(o,null,2),cursorConfig:JSON.stringify(o,null,2)}}var Jc=new Set(["type","title","description","default","enum","const","format","multipleOf","maximum","exclusiveMaximum","minimum","exclusiveMinimum","maxLength","minLength","pattern","maxItems","minItems","uniqueItems","maxProperties","minProperties","required"]),Zc=new Set(["items","additionalProperties","not"]),Gc=new Set(["allOf","anyOf","oneOf"]);function fi(e,t){if(typeof t=="string"&&t.startsWith("#/"))return t.slice(2).split("/").map(r=>decodeURIComponent(r).replace(/~1/g,"/").replace(/~0/g,"~")).reduce((r,n)=>r&&typeof r=="object"?r[n]:void 0,e)}function je(e,t,r=new Set){if(!e||typeof e!="object")return{};if(e.$ref){let s=fi(t,e.$ref);return!s||typeof s!="object"?{description:`See ${e.$ref}`}:je(s,t,r)}if(r.has(e))return e.type?{type:e.type}:{};r.add(e);let n={},o=!1;for(let[s,i]of Object.entries(e))if(s==="properties"&&i&&typeof i=="object"){n.properties={};for(let[a,l]of Object.entries(i))l?.readOnly!==!0&&(n.properties[a]=je(l,t,r))}else Zc.has(s)?n[s]=typeof i=="object"?je(i,t,r):i:Gc.has(s)&&Array.isArray(i)?n[s]=i.map(a=>je(a,t,r)):s==="nullable"?o=i===!0:Jc.has(s)&&(n[s]=i);r.delete(e),n.properties&&Array.isArray(n.required)&&(n.required=n.required.filter(s=>s in n.properties),n.required.length||delete n.required);for(let[s,i]of[["exclusiveMinimum","minimum"],["exclusiveMaximum","maximum"]])typeof n[s]=="boolean"&&(n[s]&&n[i]!==void 0?(n[s]=n[i],delete n[i]):delete n[s]);return o&&n.type&&![].concat(n.type).includes("null")&&(n.type=[].concat(n.type,"null")),n}var Qc=new Set(["path","query","header","cookie"]);function on(e,t,r){let n=[];for(let o of e){let s=`${t}[${o.index}]`;if(o.type==="simple")n.push({condition:o.condition});else if(o.type!=="regex"&&o.type!=="jsonpath")r.push(`${s}: criterion type ${o.type} is not supported, only simple, regex and jsonpath`);else if(!o.context)r.push(`${s}: a ${o.type} criterion needs a context`);else{if(o.type==="regex")try{new RegExp(o.condition)}catch(i){r.push(`${s}: ${i.message}`);continue}n.push({condition:o.condition,type:o.type,context:o.context})}}return n}function St(e,t,r,n,o,s){let i=[];for(let a of Is(e,t,r)){let l=`${n}[${a.index}]`;if(a.workflowId){s.push(`${l}: ${a.type} to another workflow is not supported`);continue}if(a.stepId&&!o.has(a.stepId)){s.push(`${l}: no step "${a.stepId}"`);continue}let p={name:a.name,type:a.type,criteria:on(a.criteria,l,s)};a.stepId&&(p.stepId=a.stepId),a.type==="retry"&&(p.retryLimit=Number.isFinite(a.retryLimit)?a.retryLimit:1,p.retryAfter=Number.isFinite(a.retryAfter)?a.retryAfter:0),i.push(p)}return i}var hi=new WeakMap;function sn(e){let t=hi.get(e);return t||(t=new Set((e?.workflows||[]).map(r=>r?.workflowId).filter(Boolean)),hi.set(e,t)),t}function Me(e,t,r,n){for(let o of xt(t))o.kind==="workflow"&&!sn(e).has(o.workflowId)&&n.push(`${r}: ${o.expr} names no workflow of this document`)}function Yc(e,t,r,n,o,s,i,a){let l=`steps.${r.stepId}`;if(r.workflowId)return(function(b,$,x,S,R,k){let E=`steps.${x.stepId}`,T=(function(C,j,U,_,N){let I=tn(U);if(!I)return sn(C).has(U)?`${j.prefix}${U}`:(N.push(`${_}: calls workflow "${U}", which is not in this document`),null);let{source:v,workflowId:M}=I,z=j.imports?.[v];if(!z){let F=(C?.sourceDescriptions||[]).find(q=>q?.name===v);return N.push(F?.type==="arazzo"?`${_}: calls ${U}, but the Arazzo source "${v}" was not loaded`:`${_}: calls ${U}, but "${v}" is not an Arazzo source description`),null}return sn(z.arazzo).has(M)?`${j.prefix}${v}.${M}`:(N.push(`${_}: calls ${U}, which is not a workflow of the Arazzo source "${v}"`),null)})(b,$,String(x.workflowId),E,k);if(!T)return null;let w=[];for(let[C,j]of(Array.isArray(x.parameters)?x.parameters:[]).entries()){let U=Re(b,j,"parameters");U?.name&&(w.push({name:U.name,value:U.value}),Me(b,U.value,`${E}.parameters[${C}]`,k))}let O={};for(let[C,j]of Object.entries(x.outputs||{}))O[C]=j,Me(b,j,`${E}.outputs.${C}`,k);let A=(C,j,U)=>St(b,C,j,`${E}.${U}`,R,k);return{stepId:x.stepId,description:x.description||"",workflow:T,parameters:w,successCriteria:on(Qt(x.successCriteria),`${E}.successCriteria`,k),onSuccess:pt(A(x.onSuccess,"successActions","onSuccess"),S.successActions),onFailure:pt(A(x.onFailure,"failureActions","onFailure"),S.failureActions),outputs:O}})(e,t,r,n,s,i);let p=_s(r);if(p){if(!Gr.includes(p.method))return i.push(`${l}.x-operation.method: "${p.method}" is not an HTTP method`),null;if(!Qr(p.url)&&!Ts(p.url))return i.push(`${l}.x-operation.url: must be an absolute http or https URL`),null;Me(e,p.url,`${l}.x-operation.url`,i)}let c=p?{source:"",method:p.method,url:p.url}:Ps(r,o),u=c&&t.names?{...c,source:t.names[c.source]}:c;if(!u){if(r.channelPath)return i.push(`${l}: AsyncAPI steps (channelPath) are not supported`),null;let b=r.operationId||r.operationPath||"(no operation)";return i.push(`${l}: operation ${b} was not found in ${[...o.keys()].join(", ")||"any source"}`),null}let d=[],g=[];for(let[b,$]of(Array.isArray(r.parameters)?r.parameters:[]).entries()){let x=Re(e,$,"parameters");if(!x?.name)continue;if(!Qc.has(x.in)){i.push(`${l}.parameters[${b}]: "in" must be path, query, header or cookie`);continue}let S=typeof x["x-allowReserved"]=="boolean"?x["x-allowReserved"]:!!u.allowReserved?.includes(x.name);u.url&&x.in==="path"&&!u.url.includes(`{${x.name}}`)?i.push(`${l}.parameters[${b}]: the x-operation URL has no {${x.name}}`):(d.push(x.in==="query"&&S?{name:x.name,in:x.in,allowReserved:!0}:{name:x.name,in:x.in}),g.push({name:x.name,in:x.in,value:x.value}),Me(e,x.value,`${l}.parameters[${b}]`,i))}let h=null;if(r.requestBody&&typeof r.requestBody=="object"){let b=r.requestBody.contentType||"application/json";h={contentType:b,payload:r.requestBody.payload??null},Array.isArray(r.requestBody.replacements)&&(h.replacements=r.requestBody.replacements.filter($=>$&&typeof $.target=="string").map($=>({target:$.target,value:$.value}))),d.push({name:"body",in:"body",contentType:b}),Me(e,r.requestBody,`${l}.requestBody`,i)}let y=St(e,r.onSuccess,"successActions",`${l}.onSuccess`,s,i),m=St(e,r.onFailure,"failureActions",`${l}.onFailure`,s,i),f={};for(let[b,$]of Object.entries(r.outputs||{}))f[b]=$,Me(e,$,`${l}.outputs.${b}`,i);return{stepId:r.stepId,description:r.description||"",operation:{source:u.source,method:u.method.toUpperCase(),...u.url?{url:u.url}:{path:u.path},params:d,security:Array.isArray(u.security)?u.security.filter(b=>b&&typeof b=="object"):[]},parameters:g,requestBody:h,security:(function(b,$,x,S,R,k,E){let T=[];for(let w of Rs($,x)){let O=`${w.inherited?"x-security":`${k}.x-security`}[${w.index}]`;if(!!w.schemeName==!!w.scheme){E.push(`${O}: needs exactly one of schemeName or scheme`);continue}if(w.schemeName&&!S.source){E.push(`${O}: schemeName can't be used with x-operation: define the scheme inline`);continue}let A=w.scheme||R?.[S.source]?.[w.schemeName];if(!A){E.push(`${O}: no security scheme "${w.schemeName}" in ${S.source}`);continue}let C=Es(A);if(!C){E.push(`${O}: ${Zr(A)} security is not supported`);continue}if(C==="apiKey"&&(!A.name||!["header","query","cookie"].includes(A.in))){E.push(`${O}: an apiKey scheme needs a name and in: header, query or cookie`);continue}let j=C==="bearer"?["token","accessToken"]:Cs[C],U={};for(let N of j)w.values[N]!==void 0&&(U[N]=w.values[N]);if(!Object.keys(U).length){E.push(`${O}: values needs ${Cs[C].join(" and ")}`);continue}Me(b,U,O,E);let _={type:A.type};for(let N of["scheme","in","name"])A[N]&&(_[N]=A[N]);T.push({scheme:_,values:U})}return T})(e,n.raw,r,u,a,l,i),successCriteria:on(Qt(r.successCriteria),`${l}.successCriteria`,i),onSuccess:pt(y,n.successActions),onFailure:pt(m,n.failureActions),outputs:f}}function mi(e,t,r,n,o){if(t.chain.has(e))return;let s=new Set(t.chain).add(e),i=t.names?new Map(Object.entries(t.names).filter(([,l])=>r.has(l)).map(([l,p])=>[l,r.get(p)])):r,a=Array.isArray(e?.workflows)?e.workflows:[];for(let[l,p]of a.entries()){if(!p?.workflowId)continue;let c=[],u=Array.isArray(p.steps)?p.steps:[],d=new Set(u.map(f=>f?.stepId).filter(Boolean)),g={raw:p,successActions:St(e,p.successActions,"successActions","successActions",d,c),failureActions:St(e,p.failureActions,"failureActions","failureActions",d,c)},h=u.filter(f=>f?.stepId).map(f=>Yc(e,t,f,g,i,d,c,n)).filter(Boolean);h.length||c.push("has no runnable step");let y={};for(let[f,b]of Object.entries(p.outputs||{}))y[f]=b,Me(e,b,`outputs.${f}`,c);t.prefix&&xt(p).some(f=>f.kind==="workflow")&&c.push("$workflows expressions are not supported in a workflow of another document");let m=`${t.prefix}${p.workflowId}`;o.push({id:m,imported:!!t.prefix,doc:e,wi:l,w:p,problems:c,steps:h,outputs:y})}for(let[l,p]of Object.entries(t.imports||{}))p?.arazzo&&mi(p.arazzo,{prefix:`${t.prefix}${l}.`,names:p.sourceNames||{},imports:p.arazzoSources||{},chain:s},r,n,o)}function Xc(e,t={}){let r=t.sources||new Map,n=[];mi(e,{prefix:"",names:t.sourceNames||null,imports:t.arazzoSources||{},chain:new Set},r,t.schemes,n);let o=p=>!p.problems.length,s=new Map(n.map(p=>[p.id,p]));for(let p=!0;p;){p=!1;for(let c of n.filter(o))for(let u of c.steps){let d=u.workflow&&s.get(u.workflow);d&&!o(d)&&(c.problems.push(`steps.${u.stepId}: calls workflow "${u.workflow}", which can't run${d.imported?`: ${d.problems.join("; ")}`:""}`),p=!0)}}let i=(p,c=new Set)=>c.has(p)?[]:(c.add(p),p.steps.flatMap(u=>u.workflow?i(s.get(u.workflow),c):[u.operation.method])),a=[],l={};for(let p of n){let{id:c,imported:u,doc:d,wi:g,w:h,problems:y}=p;if(u){y.length||(l[c]=gi(p,d));continue}if(y.length){t.onProblem?.({level:"error",path:`workflows[${g}]`,message:`workflow ${h.workflowId} is left out of the MCP export: ${y.join("; ")}`,workflowId:h.workflowId,reasons:y});continue}let m=gi(p,d),{inputs:f}=m,b=i(p);a.push({name:Ke(h.workflowId),description:Ve(h.summary||h.description||h.workflowId),inputSchema:f,annotations:{readOnlyHint:b.every($=>$==="GET"),...ui(b),idempotentHint:!1},workflow:h.workflowId}),l[c]=m}return{tools:a,workflows:l}}function gi({id:e,w:t,steps:r,outputs:n},o){let s=t.inputs?je(t.inputs,o):{type:"object",properties:{}};return s.type||="object",s.properties||={},{workflowId:e,summary:t.summary||"",description:t.description||"",inputs:s,steps:r,outputs:n}}function Te(e){return!e||typeof e!="object"?!1:e.xInternal===!0||e.xInternal==="true"||e.xHidden===!0||e.xHidden==="true"||e["x-internal"]===!0||e["x-internal"]==="true"||e["x-hidden"]===!0||e["x-hidden"]==="true"||e.rawOperation?.["x-internal"]===!0||e.rawOperation?.["x-internal"]==="true"||e.rawOperation?.["x-hidden"]===!0||e.rawOperation?.["x-hidden"]==="true"}function yi(e){return!!e&&!Te(e)&&(!!e.descriptionOnly||(function(t){return(t?.paths||[]).filter(r=>!Te(r))})(e).length>0)}var eu=["get","put","post","delete","options","head","patch","trace","query"],tu=["type","description","in","name","scheme","bearerFormat","openIdConnectUrl"];function wi(e){return"specLoadError"in e||Array.isArray(e.tags)&&e.tags.some(t=>Array.isArray(t?.paths))}function an(e,t){for(let r=0;r<10&&typeof e?.$ref=="string"&&e.$ref.startsWith("#/");r++){let n=t;for(let o of e.$ref.slice(2).split("/")){let s=decodeURIComponent(o).replace(/~1/g,"/").replace(/~0/g,"~");n=n?.[s]}if(!n||typeof n!="object")return e;e=n}return e}function ru(e,t){let r=[];if(t){let s=new Set((function(i){let a=new Set((function(l){let p=l?.tagGroups||[],c=d=>String(d?.name||"").toLowerCase(),u=new Set(p.flatMap(d=>(d.tags||[]).map(c)));return[...p.filter(d=>!Te(d)).map(d=>({group:d,tags:(d.tags||[]).filter(yi)})),{group:null,tags:(l?.tags||[]).filter(d=>yi(d)&&!u.has(c(d)))}].filter(d=>d.tags.length>0)})(i).flatMap(l=>l.tags));return(i?.tags||[]).filter(l=>a.has(l))})(e));for(let i of e.tags||[])for(let a of i.paths||[])r.push({method:String(a.method||"get").toLowerCase(),path:a.path||"",operationId:a.rawOperation?.operationId||"",summary:a.summary||"",description:a.description||"",deprecated:a.deprecated===!0,isWebhook:a.isWebhook===!0,internal:Te(a)||!s.has(i),resource:a.rawOperation?.["x-mcp-resource"],parameters:Array.isArray(a.parameters)?a.parameters:[],requestBody:a.requestBody||null,security:a.security,tag:i.name||""});return r}let n=(function(s){let i=d=>String(d).toLowerCase(),a=new Map;for(let d of Array.isArray(s.tags)?s.tags:[])typeof d?.name=="string"&&!a.has(i(d.name))&&a.set(i(d.name),d);let l=s["x-tagGroups"]||s["x-tag-groups"],p=Array.isArray(l)&&l.length>0,c=d=>{if(p){let y=l.filter(m=>m?.name&&Array.isArray(m.tags)&&m.tags.some(f=>i(f)===d));return y.length>0&&y.every(Te)}let g=a.get(d),h=new Set([g]);for(;typeof g?.parent=="string";){let y=a.get(i(g.parent));if(!y||h.has(y))break;h.add(y),g=y}return Te(g)},u=d=>Te(a.get(d))||c(d);return d=>{let g=(Array.isArray(d.tags)?d.tags:[]).map(i),h=g.filter(m=>(a.get(m)?.kind||"nav")==="nav"),y=h.length>0?h:g;return(y.length>0?y:["general"]).every(u)}})(e),o=s=>Array.isArray(s)?s.map(i=>an(i,e)):[];for(let[s,i]of Object.entries(e.paths||{})){let a=an(i,e);if(!a||typeof a!="object")continue;let l=o(a.parameters);for(let p of eu){let c=a[p];if(!c||typeof c!="object")continue;let u=o(c.parameters),d=l.filter(g=>!u.some(h=>h?.name===g?.name&&h?.in===g?.in)).concat(u);r.push({method:p,path:s,operationId:c.operationId||"",summary:c.summary||"",description:c.description||"",deprecated:c.deprecated===!0,isWebhook:!1,internal:Te(c)||Te(a)||n(c),resource:c["x-mcp-resource"],parameters:d,requestBody:an(c.requestBody,e)||null,consumes:Array.isArray(c.consumes)?c.consumes:e.consumes,security:c.security??e.security,tag:Array.isArray(c.tags)&&c.tags[0]||""})}}return r}var nu={implicit:"implicit",password:"password",application:"clientCredentials",accessCode:"authorizationCode"};function bi(e,t){let r={},n=(o,s)=>{if(!s||typeof s!="object"||!s.type)return;let i=(function(l){if(l.type==="basic")return{...l,type:"http",scheme:"basic"};if(l.type==="oauth2"&&!l.flows&&l.flow){let p={};for(let c of["authorizationUrl","tokenUrl","scopes"])l[c]!==void 0&&(p[c]=l[c]);return{...l,flows:{[nu[l.flow]||l.flow]:p}}}return l})(s),a={};for(let l of tu)i[l]!==void 0&&(a[l]=i[l]);i.type==="oauth2"&&i.flows&&typeof i.flows=="object"&&(a.flows=i.flows),r[o]=a};if(t)for(let o of e.securitySchemes||[])o?.securitySchemeId&&o.securitySchemeId!=="_rapidoc_api_key"&&n(o.securitySchemeId,o.type==="apiKey"?o:{...o,in:void 0,name:void 0});else{let o=e.components?.securitySchemes||e.securityDefinitions||{};for(let[s,i]of Object.entries(o))n(s,i?.$ref?fi(e,i.$ref):i)}return r}var At=e=>/^https?:\/\//i.test(String(e||""));function vi(e,t,r){let n=e.servers?.[0],o="";if(n?.url){o=String(n.url).trim();for(let[a,l]of Object.entries(n.variables||{}))o=o.split(`{${a}}`).join(String(l?.default??l?.enum?.[0]??""))}else!t&&e.host?o=`${e.schemes?.[0]||(At(r)?new URL(r).protocol.slice(0,-1):"https")}://${e.host}${e.basePath||""}`:!t&&e.basePath&&(o=String(e.basePath));if(At(o))return o;let s=globalThis.location?.href,i=At(r)?r:At(s)?s:"";if(i)try{let a=new URL(o||"/",i).href;return At(a)?a.replace(/\/$/,""):void 0}catch{}}function ki(e,t,r){let n=vi(e,t,r);return{...n&&{baseUrl:n},securitySchemes:bi(e,t)}}function ln(e,t){if(e.schema)return je(e.schema,t);if(e.content&&typeof e.content=="object"){let n=Object.values(e.content)[0];if(n?.schema)return je(n.schema,t)}let r={};for(let n of["type","format","enum","items","default","minimum","maximum","pattern"])e[n]!==void 0&&(r[n]=e[n]);return r.type?je(r,t):{type:"string"}}function ou(e){let t=e?.content;if(!t||typeof t!="object")return null;let r=Object.keys(t),n=r.find(o=>o==="application/json")||r.find(o=>o.endsWith("+json"))||r.find(o=>o==="application/x-www-form-urlencoded")||r.find(o=>o==="multipart/form-data")||r[0];return n?{contentType:n,schema:t[n]?.schema}:null}function cn(e,t={}){let r=e&&typeof e=="object"?e:{},n=wi(r),{includeInternal:o=!1,includeDeprecated:s=!1,includeOperations:i=!0}=t,a=r.info||{},l=a.title||"OpenAPI MCP Server",p=typeof t.arazzo=="string"?JSON.parse(t.arazzo):t.arazzo,c=(p?.sourceDescriptions||[]).find(S=>S?.name&&(!S.type||S.type==="openapi")),u=t.sourceName||c?.name||"api",d=bi(r,n),g=new Set(Object.values(d).filter(S=>S.type==="apiKey"&&S.name).map(S=>`${S.in||"header"}:${String(S.name).toLowerCase()}`)),h=[],y=new Set;for(let S of i?ru(r,n):[]){if(S.isWebhook||S.internal&&!o||S.deprecated&&!s)continue;let R=`${S.method.toUpperCase()} ${S.path}`;if(y.has(R))continue;y.add(R);let k={},E=[],T=[],w={properties:{},required:[],multipart:!1};for(let _ of S.parameters){if(!_?.name)continue;let N=_.in||"query",I=String(_.name).toLowerCase();if(N==="header"&&Wc.has(I)||g.has(`${N}:${I}`))continue;if(N==="body"){let F=ln(_,r);_.description&&(F.description=Ve(_.description)),k.body=F,_.required&&E.push("body"),T.push({name:"body",in:"body",contentType:"application/json"});continue}if(N==="formData"){let F=_.type==="file",q=F?{type:"string"}:ln(_,r);_.description&&(q.description=Ve(_.description)),w.properties[_.name]=q,_.required&&w.required.push(_.name),F&&(w.multipart=!0);continue}let v=_.name;v in k&&(v=`${_.name}_${N}`);let M=ln(_,r);_.description&&(M.description=Ve(_.description)),k[v]=M,(_.required||N==="path")&&E.push(v);let z=v===_.name?{name:_.name,in:N}:{name:_.name,in:N,arg:v};N==="query"&&_.allowReserved===!0&&(z.allowReserved=!0),T.push(z)}if(Object.keys(w.properties).length&&!k.body){let _=(S.consumes||[]).map(v=>String(v).toLowerCase()),N="application/x-www-form-urlencoded",I=w.multipart||_.includes("multipart/form-data")&&!_.includes(N)?"multipart/form-data":N;k.body={type:"object",properties:w.properties},w.required.length&&(k.body.required=w.required,E.push("body")),T.push({name:"body",in:"body",contentType:I})}let O=ou(S.requestBody);if(O){let _=O.schema?je(O.schema,r):{type:"object"};S.requestBody.description&&(_.description=Ve(S.requestBody.description)),k.body=_,S.requestBody.required&&E.push("body"),T.push({name:"body",in:"body",contentType:O.contentType})}let A={type:"object",properties:k};E.length&&(A.required=E);let C=Ve(S.summary||S.description||`${S.method.toUpperCase()} ${S.path}`),j={source:u,method:S.method.toUpperCase(),path:S.path,params:T,security:Array.isArray(S.security)?S.security.filter(_=>_&&typeof _=="object"):[]},U=S.method==="get";h.push({name:Kc(S.operationId,S.method,S.path),key:R,resource:S.resource===!0&&U&&!E.length,tool:{description:C,inputSchema:A,annotations:{readOnlyHint:U,...ui([S.method]),idempotentHint:["get","put","delete"].includes(S.method)},operation:j}})}let m={},f={[u]:ki(r,n,t.specUrl)};if(p&&typeof p=="object"){let S=new Map([[u,n?Xr(r):Xt(r)]]);for(let[k,E]of Object.entries(t.sources||{})){if(k===u||!E||typeof E!="object")continue;let T=wi(E);S.set(k,T?Xr(E):Xt(E)),f[k]=ki(E,T,t.sourceUrls?.[k])}let R=Xc(p,{sources:S,schemes:Object.fromEntries(Object.entries(f).map(([k,E])=>[k,E.securitySchemes])),arazzoSources:t.arazzoSources,sourceNames:t.sourceNames,onProblem:t.onProblem});for(let{name:k,...E}of R.tools)h.push({name:k,key:`workflow ${E.workflow}`,resource:!1,tool:E});Object.assign(m,R.workflows)}{let S={sources:f},R=new Map,k=(E,T)=>{let w=R.get(E);if(w&&w!==T)throw Error(`${w} and ${T} would both read the environment variable ${E}: rename one of them in the OpenAPI document`);R.set(E,T)};for(let[E,T]of Object.entries(kr(S)))for(let w of T)k(w,`security scheme "${E}"`);R.clear();for(let[E,T]of Object.entries(qt(S)))k(T,`source "${E}"`)}let b=Vc(h,t.toolNamePrefix||""),$=[],x=[];return h.forEach((S,R)=>{let k=b[R];$.push({name:k,...S.tool}),S.resource&&x.push({name:k,uri:`reference://${k.replace(/^get_/,"").replace(/_/g,"-")}`,description:S.tool.description,mimeType:"application/json",operation:S.tool.operation})}),{manifestVersion:1,server:{name:Ke(t.serverName||l,"api_mcp_server"),version:a.version||"1.0.0",description:Ve(a.description||"")},sources:f,tools:$,resources:x,workflows:m}}var su=`/**
 * RapiDoc MCP runtime: executes the operation tools of an MCP manifest (see manifest.js) with
 * \`fetch\`, so the same code runs in Node, browsers and edge workers. Workflow tools are run by
 * workflow-runtime.js, plugged in through the \`runWorkflow\` option, so pages and exports without
 * workflows carry no Arazzo code.
 *
 * This file is copied verbatim into every exported MCP server project as \`runtime.js\`, so it
 * imports nothing and relies only on \`fetch\`, \`URLSearchParams\`, \`TextEncoder\` and \`btoa\`.
 */

/** @param {string} text UTF-8 text as base64 */
function base64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function serialize(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value);
}

// RFC 3986 reserved characters a query value with allowReserved keeps as they are, all but "#",
// which would end the URL's query (encodeURIComponent already leaves ! ' ( ) * alone)
const RESERVED_ESCAPES = /%(3A|2F|3F|5B|5D|40|24|26|2B|2C|3B|3D)/gi;

/** A query value percent-encoded except for the reserved characters (OpenAPI \`allowReserved\`). */
function encodeAllowReserved(value) {
  return encodeURIComponent(value).replace(RESERVED_ESCAPES, (m) => decodeURIComponent(m));
}

/** The host (with port) of an absolute http or https URL, lower-case, or "" for anything else. */
function httpHost(url) {
  try {
    const u = new URL(String(url));
    return u.protocol === "http:" || u.protocol === "https:" ? u.host.toLowerCase() : "";
  } catch {
    return "";
  }
}

/**
 * The hosts a workflow names: its sources' base URLs (the manifest's and \`baseUrls\`) and the
 * x-operation URLs written out in its steps. A URL computed at run time may go only to these,
 * unless the runtime's \`externalHosts\` allows more.
 */
function knownHosts(manifest, baseUrls = {}) {
  const hosts = new Set();
  const add = (url) => {
    const host = httpHost(url);
    if (host) hosts.add(host);
  };
  for (const source of Object.values(manifest.sources || {})) add(source?.baseUrl);
  for (const url of Object.values(baseUrls)) add(url);
  for (const workflow of Object.values(manifest.workflows || {})) {
    for (const step of workflow?.steps || []) {
      const url = step?.operation?.url;
      if (url && !String(url).includes("$")) add(url);
    }
  }
  return hosts;
}

/**
 * The URL an x-operation step calls, checked: absolute http or https, and, when it was computed
 * from expressions (an input, a response), on a host the workflow names or \`externalHosts\` lists
 * (\`"*"\` for any). Otherwise an MCP server would fetch whatever URL an agent or an API hands it.
 */
function externalUrl(manifest, operation, options) {
  const url = String(options.url ?? operation.url);
  const host = httpHost(url);
  if (!host) throw new Error(\`x-operation URL "\${url}" is not an absolute http or https URL\`);
  if (!String(operation.url).includes("$")) return url;
  const allowed = (options.externalHosts || []).map((h) => String(h).toLowerCase());
  if (allowed.includes("*") || allowed.includes(host) || allowed.includes(new URL(url).hostname)) {
    return url;
  }
  if ((options.knownHosts || knownHosts(manifest, options.baseUrls)).has(host)) return url;
  throw new Error(
    \`x-operation URL host \${host} is not allowed: a URL computed at run time may only go to a host the workflow names, unless the runtime's externalHosts lists it\`,
  );
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The manifest version this runtime reads; buildMcpManifest writes it as \`manifestVersion\`. */
export const MANIFEST_VERSION = 1;

/** A short stable hash of a text (FNV-1a, 8 hex digits), for names that must not depend on order. */
export function shortHash(text) {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(String(text))) {
    h ^= byte;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** An id in UPPER_SNAKE: \`petstoreAuth\` and \`petstore-auth\` are both \`PETSTORE_AUTH\`. */
function upperSnake(id) {
  return String(id ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toUpperCase();
}

/**
 * The environment variable that holds a security scheme's credential: \`MCP_AUTH_<SCHEME>\`, the
 * scheme id in upper snake case (\`petstore_auth\` \u2192 \`MCP_AUTH_PETSTORE_AUTH\`). Always inside the
 * \`MCP_AUTH_\` prefix, so a scheme named \`path\` or \`token\` never reads \`$PATH\` or \`$TOKEN\`. An id
 * with no Latin letter or digit gets a hash of itself.
 */
export function envNameFor(schemeId) {
  const id = String(schemeId ?? "");
  return \`MCP_AUTH_\${upperSnake(id) || \`SCHEME_\${shortHash(id).toUpperCase()}\`}\`;
}

const isBasic = (scheme) =>
  scheme?.type === "http" && String(scheme.scheme).toLowerCase() === "basic";

/**
 * The environment variables each security scheme's credential is read from, by scheme id:
 * \`[MCP_AUTH_<SCHEME>]\`, or for HTTP Basic \`[MCP_AUTH_<SCHEME>_USERNAME, MCP_AUTH_<SCHEME>_PASSWORD]\`.
 *
 * @param {object} manifest
 * @returns {Record<string, string[]>}
 */
export function credentialEnvNames(manifest) {
  const names = {};
  for (const source of Object.values(manifest?.sources || {})) {
    for (const [id, scheme] of Object.entries(source?.securitySchemes || {})) {
      const key = envNameFor(id);
      names[id] = isBasic(scheme) ? [\`\${key}_USERNAME\`, \`\${key}_PASSWORD\`] : [key];
    }
  }
  return names;
}

/**
 * Credentials for every security scheme in the manifest, read from the environment variables
 * credentialEnvNames lists, and from no other: \`MCP_AUTH_<SCHEME>\`, or
 * \`MCP_AUTH_<SCHEME>_USERNAME\` and \`MCP_AUTH_<SCHEME>_PASSWORD\` for HTTP Basic.
 *
 * @param {object} manifest
 * @param {Record<string, string|undefined>} env such as \`process.env\`
 * @returns {Record<string, string|{ username: string, password: string }>}
 */
export function credentialsFromEnv(manifest, env = {}) {
  const credentials = {};
  const given = (v) => v !== undefined && v !== "";
  for (const source of Object.values(manifest?.sources || {})) {
    for (const [id, scheme] of Object.entries(source?.securitySchemes || {})) {
      const key = envNameFor(id);
      if (isBasic(scheme)) {
        const username = env[\`\${key}_USERNAME\`];
        const password = env[\`\${key}_PASSWORD\`];
        if (given(username) || given(password)) {
          credentials[id] = { username: username || "", password: password || "" };
        }
      } else if (given(env[key])) credentials[id] = env[key];
    }
  }
  return credentials;
}

/**
 * The environment variable each source's base URL is read from, by source name: \`MCP_BASE_URL\`
 * when the manifest has one source, \`MCP_BASE_URL_<SOURCE>\` (the source name in upper snake case)
 * each when it has several, so one source's requests and credentials never go to another's host.
 *
 * @param {object} manifest
 * @returns {Record<string, string>}
 */
export function baseUrlEnvNames(manifest) {
  const sources = Object.keys(manifest?.sources || {});
  if (sources.length === 1) return { [sources[0]]: "MCP_BASE_URL" };
  return Object.fromEntries(
    sources.map((name) => [
      name,
      \`MCP_BASE_URL_\${upperSnake(name) || \`SOURCE_\${shortHash(name).toUpperCase()}\`}\`,
    ]),
  );
}

/**
 * Base URLs from the environment, as createMcpRuntime's \`baseUrls\`: the variables
 * baseUrlEnvNames lists. Throws when \`MCP_BASE_URL\` is set for a manifest with several sources,
 * naming the variables to set instead.
 *
 * @param {object} manifest
 * @param {Record<string, string|undefined>} env such as \`process.env\`
 * @returns {Record<string, string>}
 */
export function baseUrlsFromEnv(manifest, env = {}) {
  const names = baseUrlEnvNames(manifest);
  const list = Object.values(names);
  if (list.length > 1 && env.MCP_BASE_URL) {
    throw new Error(
      \`MCP_BASE_URL is for a server with one API; this one has \${list.length}: set \${list.join(", ")} instead\`,
    );
  }
  const baseUrls = {};
  for (const [source, name] of Object.entries(names)) if (env[name]) baseUrls[source] = env[name];
  return baseUrls;
}

/**
 * The base URL as an absolute http(s) URL, or "". A relative one is resolved against the page's
 * address in a browser (where \`fetch\` would resolve it the same way) and is "" elsewhere.
 */
function absoluteBase(url) {
  const text = String(url || "");
  if (!text) return "";
  if (httpHost(text)) return text;
  const page = globalThis.location?.href;
  if (!httpHost(page)) return "";
  try {
    return new URL(text, page).href;
  } catch {
    return "";
  }
}

/**
 * The sources whose requests have nowhere to go: no absolute base URL in the manifest (the
 * OpenAPI document had no server, or a relative one) and none in \`baseUrls\`.
 *
 * @param {object} manifest
 * @param {Record<string, string>} [baseUrls] by source name
 * @returns {string[]} source names
 */
export function sourcesWithoutBaseUrl(manifest, baseUrls = {}) {
  return Object.entries(manifest?.sources || {})
    .filter(([name, source]) => !absoluteBase(baseUrls[name] || source?.baseUrl))
    .map(([name]) => name);
}

function noBaseUrlMessage(manifest, sourceName) {
  const variable = baseUrlEnvNames(manifest)[sourceName] || "MCP_BASE_URL";
  return \`No base URL for the API "\${sourceName}": its OpenAPI document names no absolute server URL. Set \${variable} (rapidoc mcp serve with one API also takes --base-url), or pass baseUrls to the runtime\`;
}

/** Sets a header, replacing one of the same name in any case. */
function setHeader(headers, name, value) {
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === name.toLowerCase()) delete headers[key];
  }
  headers[name] = value;
}

/**
 * Sends one credential the way its scheme says: an API key in its header, query parameter or
 * cookie, HTTP Basic from "user:password" or \`{ username, password }\`, and a bearer token for
 * http bearer, oauth2 and openIdConnect. A later credential for the same place replaces an earlier one.
 */
function applyCredential(scheme, credential, target) {
  const token =
    typeof credential === "string" ? credential : credential?.token || credential?.accessToken;
  if (scheme.type === "apiKey") {
    const value = serialize(credential);
    if (scheme.in === "query") target.query.set(scheme.name, value);
    else if (scheme.in === "cookie") {
      const prefix = \`\${scheme.name}=\`;
      const kept = target.cookies.filter((c) => !c.startsWith(prefix));
      target.cookies.splice(0, target.cookies.length, ...kept, prefix + encodeURIComponent(value));
    } else setHeader(target.headers, scheme.name || "Authorization", value);
  } else if (isBasic(scheme)) {
    const pair =
      typeof credential === "string"
        ? credential
        : \`\${credential?.username ?? ""}:\${credential?.password ?? ""}\`;
    setHeader(target.headers, "Authorization", \`Basic \${base64(pair)}\`);
  } else if (token) {
    setHeader(target.headers, "Authorization", \`Bearer \${serialize(token)}\`);
  }
}

/**
 * The hosts \`MCP_EXTERNAL_HOSTS\` lists (comma-separated; \`*\` for any), as createMcpRuntime's
 * \`externalHosts\`: where a workflow's x-operation URL computed at run time may go besides the
 * hosts the workflow names. Every server that runs workflows reads the same variable.
 *
 * @param {Record<string, string|undefined>} env such as \`process.env\`
 * @returns {string[]}
 */
export function externalHostsFromEnv(env = {}) {
  return String(env.MCP_EXTERNAL_HOSTS || "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
}

/**
 * Adds the credentials a security requirement asks for. \`security\` is a list of alternatives,
 * each \`{ schemeId: scopes }\`; the first alternative every credential of which is known is used.
 * With none fully known, nothing is sent when an alternative is empty (anonymous access), else
 * the first alternative is applied as far as credentials go, so the API's 401 says what is missing.
 */
function applySecurity(security, schemes, credentials, target) {
  if (!Array.isArray(security) || !security.length) return;
  const known = (alt) => Object.keys(alt).every((id) => credentials[id] !== undefined);
  let chosen = security.find(known);
  if (!chosen) {
    if (security.some((alt) => !Object.keys(alt).length)) return;
    chosen = security[0];
  }
  for (const id of Object.keys(chosen)) {
    const scheme = schemes?.[id];
    const credential = credentials[id];
    if (scheme && credential !== undefined) applyCredential(scheme, credential, target);
  }
}

/**
 * Adds a workflow step's \`x-security\` credentials, after the operation's own, in order: where
 * two set the same header, query parameter or cookie, the later one wins. Each entry is
 * \`{ scheme, values }\` with its values filled in (\`apiKey\`, \`username\` and \`password\`, or
 * \`token\`); an entry whose values are missing (an input not given) sends nothing.
 */
function applyStepSecurity(entries, target) {
  const given = (v) => v !== undefined && v !== null && v !== "";
  for (const { scheme, values = {} } of entries || []) {
    if (!scheme) continue;
    let credential;
    if (scheme.type === "apiKey") credential = values.apiKey;
    else if (scheme.type === "http" && String(scheme.scheme).toLowerCase() === "basic") {
      if (given(values.username) || given(values.password)) {
        credential = {
          username: serialize(values.username ?? ""),
          password: serialize(values.password ?? ""),
        };
      }
    } else credential = given(values.token) ? values.token : values.accessToken;
    if (given(credential)) applyCredential(scheme, credential, target);
  }
}

/**
 * The HTTP request a tool call makes, without sending it.
 *
 * @param {object} manifest
 * @param {object} operation a tool's or resource's \`operation\`
 * @param {object} args the tool arguments
 * @param {object} [options]
 * @param {object} [options.credentials] by security scheme id
 * @param {Record<string, string>} [options.baseUrls] by source name, overriding the manifest
 * @param {string} [options.url] an x-operation step's URL with its expressions filled in
 * @param {string[]} [options.externalHosts] hosts an x-operation URL computed at run time may go
 *   to besides those the workflow names; \`"*"\` allows any
 * @param {object[]} [options.security] a workflow step's \`x-security\` credentials, values filled
 *   in (\`{ scheme, values }\`), sent after the operation's own
 * @returns {{ url: string, method: string, headers: Record<string, string>, body?: string }}
 */
export function buildRequest(manifest, operation, args = {}, options = {}) {
  const source = manifest.sources?.[operation.source] || {};
  // An x-operation step names its own URL, no source
  const base = operation.url
    ? ""
    : absoluteBase(options.baseUrls?.[operation.source] || source.baseUrl).replace(/\\/$/, "");
  // Never a request to a relative URL, which Node cannot send and which names no API
  if (!operation.url && !base) throw new Error(noBaseUrlMessage(manifest, operation.source));
  const headers = {};
  const query = new URLSearchParams();
  // Query parameters with allowReserved, as "name=value" pairs: URLSearchParams would encode them
  const reservedQuery = [];
  const cookies = [];
  let path = operation.url ? externalUrl(manifest, operation, options) : operation.path || "";
  let body;
  for (const p of operation.params || []) {
    const value = args[p.arg || p.name];
    if (value === undefined || value === null) continue;
    if (p.in === "path") {
      const segment = serialize(value);
      // Percent-encoding keeps "/" inside the segment, but "." and ".." are dot segments that URL
      // parsing resolves: "/orders/../items" would call "/items"
      if (segment === "." || segment === "..") {
        throw new Error(\`Path parameter \${p.name} can't be "\${segment}"\`);
      }
      path = path.split(\`{\${p.name}}\`).join(encodeURIComponent(segment));
    } else if (p.in === "query") {
      for (const v of Array.isArray(value) ? value : [value]) {
        if (p.allowReserved) {
          reservedQuery.push(\`\${encodeURIComponent(p.name)}=\${encodeAllowReserved(serialize(v))}\`);
        } else query.append(p.name, serialize(v));
      }
    } else if (p.in === "header") {
      headers[p.name] = serialize(value);
    } else if (p.in === "cookie") {
      cookies.push(\`\${p.name}=\${encodeURIComponent(serialize(value))}\`);
    } else if (p.in === "body") {
      body = { contentType: p.contentType || "application/json", value };
    }
  }
  const missing = path.match(/\\{[^}]+\\}/g);
  if (missing) {
    const err = new Error(\`Missing path parameter \${missing.join(", ")}\`);
    // The names, for a caller that says where each should have come from (the workflow runtime)
    err.missingPathParams = missing.map((name) => name.slice(1, -1));
    throw err;
  }

  const target = { headers, query, cookies };
  applySecurity(operation.security, source.securitySchemes, options.credentials || {}, target);
  applyStepSecurity(options.security, target);

  const request = { url: base + path, method: operation.method || "GET", headers };
  const qs = [query.toString(), ...reservedQuery].filter(Boolean).join("&");
  if (qs) request.url += (request.url.includes("?") ? "&" : "?") + qs;
  if (cookies.length) headers.Cookie = cookies.join("; ");
  if (!Object.keys(headers).some((h) => h.toLowerCase() === "accept")) {
    headers.Accept = "application/json";
  }
  if (body) {
    if (body.contentType === "application/x-www-form-urlencoded") {
      const form = new URLSearchParams();
      for (const [k, v] of Object.entries(body.value || {})) form.append(k, serialize(v));
      request.body = form.toString();
      headers["Content-Type"] = body.contentType;
    } else {
      request.body = typeof body.value === "string" ? body.value : JSON.stringify(body.value);
      headers["Content-Type"] = body.contentType.startsWith("multipart/")
        ? "application/json"
        : body.contentType;
    }
  }
  return request;
}

// Why a request could not be sent, from the error's code (Node puts it on err.cause)
const NETWORK_REASONS = {
  ECONNREFUSED: "connection refused",
  ENOTFOUND: "host not found",
  EAI_AGAIN: "host not found",
  ECONNRESET: "the connection was reset",
  ETIMEDOUT: "the connection timed out",
  EHOSTUNREACH: "host unreachable",
  ENETUNREACH: "network unreachable",
};

/**
 * A failed fetch in words: "could not reach api.example.com: connection refused". An error with a
 * message of its own (a timeout the caller's fetch set) keeps it.
 */
export function describeFetchError(err, url) {
  // A timeout or an abort is a DOMException, whose \`code\` is a number (23, 20) that says nothing
  if (err?.name === "TimeoutError") return "no response within the time allowed";
  if (err?.name === "AbortError") return "the request was stopped";
  const anyCode = err?.cause?.code || err?.code;
  const code = typeof anyCode === "string" ? anyCode : "";
  let host = "";
  try {
    host = new URL(url).host;
  } catch {
    // a URL that can't be parsed: say so without a host
  }
  const reach = host ? \`could not reach \${host}\` : "could not send the request";
  if (code && NETWORK_REASONS[code]) return \`\${reach}: \${NETWORK_REASONS[code]}\`;
  if (code && /CERT|SELF_SIGNED|UNABLE_TO_VERIFY|TLS|SSL/i.test(code))
    return \`\${reach}: its TLS certificate was not accepted (\${code})\`;
  if (code) return \`\${reach}: \${code}\`;
  // No code, but a reason of fetch's own: a port it refuses to call ("bad port"), say
  if (err?.cause?.message) return \`\${reach}: \${err.cause.message}\`;
  // fetch's own message says nothing ("fetch failed", "Failed to fetch"); a browser won't say more
  if (err?.name === "TypeError" && /fetch|network|load failed/i.test(err.message || ""))
    return "document" in globalThis
      ? \`\${reach}: the server did not answer, or does not allow requests from this page (CORS)\`
      : reach;
  return err?.message || String(err);
}

function errorResult(text) {
  return { isError: true, content: [{ type: "text", text }] };
}

/**
 * @param {object} manifest from buildMcpManifest()
 * @param {object} [options]
 * @param {typeof fetch} [options.fetch] defaults to the global fetch
 * @param {object} [options.credentials] by security scheme id: an API key or token string, or
 *   \`{ username, password }\` for HTTP Basic
 * @param {Record<string, string>} [options.baseUrls] by source name, overriding the manifest
 * @param {string[]} [options.externalHosts] hosts a workflow's x-operation URL computed at run
 *   time (from an input or a response) may go to, besides the hosts the workflow names (its
 *   sources' and its written-out x-operation URLs'); \`["*"]\` allows any, as in a browser page
 * @param {Function} [options.runWorkflow] \`(runtime, tool, args, hooks) => Promise<result>\` from
 *   workflow-runtime.js; without it a workflow tool answers with an error result
 * @returns {{ manifest: object, listTools(): object[], listResources(): object[],
 *   callTool(name: string, args?: object, hooks?: object): Promise<object>,
 *   readResource(uri: string): Promise<object>, execute(operation: object, args: object,
 *   extra?: { headers?: object, security?: object[], url?: string, beforeSend?: Function,
 *   credentials?: object }):
 *   Promise<object> }} MCP results: \`callTool\` returns \`{ content, structuredContent?,
 *   isError? }\`, \`readResource\` returns \`{ contents }\`. \`execute\` sends one operation and returns
 *   \`{ request, response, headers, text, data }\` or \`{ request?, error }\`, for workflow runners.
 */
export function createMcpRuntime(manifest, options = {}) {
  if (manifest?.manifestVersion !== MANIFEST_VERSION) {
    throw new Error(
      \`This MCP runtime reads manifest version \${MANIFEST_VERSION}, and the manifest is \${
        manifest?.manifestVersion === undefined
          ? "not versioned (no manifestVersion)"
          : \`version \${JSON.stringify(manifest.manifestVersion)}\`
      }. Build the manifest again, or use the runtime of the RapiDoc version that wrote it.\`,
    );
  }
  const fetchImpl = options.fetch || globalThis.fetch;
  const requestOptions = {
    credentials: options.credentials || {},
    baseUrls: options.baseUrls || {},
    externalHosts: options.externalHosts || [],
    knownHosts: knownHosts(manifest, options.baseUrls),
  };
  const tools = new Map((manifest.tools || []).map((t) => [t.name, t]));
  const resources = new Map((manifest.resources || []).map((r) => [r.uri, r]));

  async function send(operation, args, extra = {}) {
    let request;
    try {
      request = buildRequest(manifest, operation, args, {
        ...requestOptions,
        // A workflow's authenticate hook: its credentials, by scheme id, over the runtime's own
        ...(extra.credentials && {
          credentials: { ...requestOptions.credentials, ...extra.credentials },
        }),
        security: extra.security,
        url: extra.url,
      });
      if (extra.headers) request.headers = { ...request.headers, ...extra.headers };
    } catch (err) {
      return {
        error: errorResult(err.message),
        ...(err.missingPathParams && { missingPathParams: err.missingPathParams }),
      };
    }
    // A workflow's beforeRequest hook: sees the request as it will be sent, credentials applied, and
    // may change it in place (sign it, say) or keep it from being sent
    if (extra.beforeSend && (await extra.beforeSend(request)) === false) {
      return { request, error: errorResult("The request was not sent") };
    }
    let response;
    let text;
    try {
      response = await fetchImpl(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
      });
      // The body too: a connection that drops, or a timeout that passes, while it arrives
      text = await response.text();
    } catch (err) {
      return { request, error: errorResult(describeFetchError(err, request.url)) };
    }
    const headers = {};
    if (typeof response.headers?.forEach === "function") {
      response.headers.forEach((v, k) => (headers[k] = v));
    }
    return { request, response, headers, text, data: parseJson(text) };
  }

  const runtime = {
    manifest,
    execute: send,
    listTools() {
      return [...tools.values()].map(({ name, description, inputSchema, annotations }) => ({
        name,
        description,
        inputSchema,
        annotations,
      }));
    },
    listResources() {
      return [...resources.values()].map(({ name, uri, description, mimeType }) => ({
        name,
        uri,
        description,
        mimeType,
      }));
    },
    async callTool(name, args = {}, hooks = {}) {
      const tool = tools.get(name);
      if (!tool) return errorResult(\`Unknown tool "\${name}"\`);
      if (tool.workflow) {
        if (!options.runWorkflow) {
          return errorResult(
            \`Tool "\${name}" is a workflow; this runtime was created without workflow support\`,
          );
        }
        return options.runWorkflow(runtime, tool, args, hooks);
      }
      if (!tool.operation) return errorResult(\`Tool "\${name}" has nothing to run\`);
      const { error, response, text, data } = await send(tool.operation, args || {});
      if (error) return error;
      const pretty = data === undefined ? text : JSON.stringify(data, null, 2);
      if (!response.ok) {
        return errorResult(
          \`HTTP \${response.status}\${response.statusText ? \` \${response.statusText}\` : ""}\\n\${pretty}\`,
        );
      }
      const result = { content: [{ type: "text", text: pretty }] };
      if (data && typeof data === "object" && !Array.isArray(data)) result.structuredContent = data;
      return result;
    },
    async readResource(uri) {
      const resource = resources.get(uri);
      if (!resource) throw new Error(\`Unknown resource "\${uri}"\`);
      const { error, response, text } = await send(resource.operation, {});
      if (error) throw new Error(error.content[0].text);
      if (!response.ok) throw new Error(\`HTTP \${response.status} reading \${uri}: \${text}\`);
      return { contents: [{ uri, mimeType: resource.mimeType || "application/json", text }] };
    },
  };
  return runtime;
}
`,iu=`/**
 * MCP server over stdio for the API described in manifest.json. Exported by RapiDoc.
 *
 * The tools, resources and the API's base URL come from the manifest and the requests are made
 * by runtime.js, so this file is the same for every API. Everything it reads from the environment
 * starts with MCP_ (README.md and mcp.json name the exact variables):
 *   MCP_AUTH_<SCHEME>    a security scheme's credential (_USERNAME and _PASSWORD for HTTP Basic)
 *   MCP_BASE_URL         the API's base URL (MCP_BASE_URL_<SOURCE> each with several APIs)
 *   MCP_EXTERNAL_HOSTS   hosts a workflow's URL computed at run time may go to
 */
import { readFileSync } from "node:fs";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import {
  baseUrlEnvNames,
  baseUrlsFromEnv,
  createMcpRuntime,
  credentialsFromEnv,
  externalHostsFromEnv,
  sourcesWithoutBaseUrl,
} from "./runtime.js";

// workflow-runtime.js is part of the export only when the manifest has workflow tools
const { runWorkflow } = await import("./workflow-runtime.js").catch(() => ({
  runWorkflow: undefined,
}));

const manifest = JSON.parse(readFileSync(new URL("./manifest.json", import.meta.url), "utf8"));

const baseUrls: Record<string, string> = baseUrlsFromEnv(manifest, process.env);
for (const source of sourcesWithoutBaseUrl(manifest, baseUrls)) {
  console.error(
    \`[MCP] \${manifest.server.name}: no base URL for "\${source}". Set \${baseUrlEnvNames(manifest)[source]}; until then its tools answer with an error.\`,
  );
}
const runtime = createMcpRuntime(manifest, {
  credentials: credentialsFromEnv(manifest, process.env),
  baseUrls,
  // Hosts a workflow's x-operation URL computed at run time may go to, besides those it names
  externalHosts: externalHostsFromEnv(process.env),
  runWorkflow,
});

const server = new Server(
  { name: manifest.server.name, version: manifest.server.version },
  { capabilities: { tools: {}, resources: {} } },
);
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: runtime.listTools() }));
server.setRequestHandler(CallToolRequestSchema, async (request) =>
  runtime.callTool(request.params.name, request.params.arguments ?? {}),
);
server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: runtime.listResources(),
}));
server.setRequestHandler(ReadResourceRequestSchema, async (request) =>
  runtime.readResource(request.params.uri),
);

await server.connect(new StdioServerTransport());
console.error(\`[MCP] \${manifest.server.name}: \${manifest.tools.length} tools on stdio\`);
`;function au(e,t={}){let r=e.server.name||"api_mcp_server",n=Object.keys(e.workflows||{}).length>0,o=kr(e),s=qt(e),i=di(t.serverName||r,{env:pi(e),serverPath:t.serverPath}),a={name:Ke(t.serverName||r).replace(/_/g,"-"),version:e.server.version||"1.0.0",private:!0,type:"module",scripts:{start:"tsx server.ts"},dependencies:{"@modelcontextprotocol/sdk":"^1.12.0"},devDependencies:{tsx:"^4.19.0"}},l=Object.entries(o).map(([g,h])=>{let y=(f=>Object.values(e.sources).map(b=>b.securitySchemes?.[f]).find(Boolean))(g);if(h.length>1)return`- \`${h[0]}\` and \`${h[1]}\`: the user name and password for HTTP Basic (security scheme \`${g}\`)`;let m=y?.type==="apiKey"?`the API key sent as ${y.in||"header"} \`${y.name}\``:"the bearer token";return`- \`${h[0]}\`: ${m} (security scheme \`${g}\`)`}),p=Object.keys(e.sources).length>1,c=Object.entries(e.sources).map(([g,{baseUrl:h}])=>{let y=p?` of \`${g}\``:"";return h?`- \`${s[g]}\`: overrides the base URL${y} in the manifest (${h})`:`- \`${s[g]}\`: **required**, the base URL${y}. The OpenAPI document names no absolute server URL, so the manifest has none and a tool call answers with an error until this is set`}),u=[...Object.entries(e.sources).filter(([,g])=>!g.baseUrl).map(([g])=>`${s[g]}="https://api.example.com" `),...Object.values(o).flatMap(g=>g.map(h=>`${h}="..." `))],d=`# ${e.server.name} MCP server

Exported by RapiDoc from the API's OpenAPI document. \`manifest.json\` lists ${e.tools.length} tools${n?` (${Object.keys(e.workflows).length} of them workflows)`:""}${e.resources.length?` and ${e.resources.length} resources`:""}; \`server.ts\` serves them over stdio and \`runtime.js\` makes the requests${n&&t.workflowRuntime?", with workflow-runtime.js running the workflows":""}.

## Run

\`\`\`bash
npm install
${u.length>2?u.map(g=>`${g}\\
`).join(""):u.join("")}npm start
\`\`\`

Environment variables (the server reads no variable outside the \`MCP_\` prefix):

${[...l,...c].join(`
`)}${(function(g){return Object.values(g.workflows||{}).some(h=>(h?.steps||[]).some(y=>String(y?.operation?.url||"").includes("$")))})(e)?"\n- `MCP_EXTERNAL_HOSTS`: hosts, separated by commas, that a workflow step's URL computed at run time (`x-operation`) may go to besides those the workflow names; `*` allows any":""}

## Use with an AI app

Any app that can start a local MCP server works: Claude Desktop, Cursor, Claude Code, Codex and
others. Copy the \`mcpServers\` entry from \`mcp.json\` into the app's MCP configuration (apps
with another file format take the same command, arguments and variables),
${t.serverPath?"":"replace the path in `args` with the absolute path of this folder's `server.ts`, "}and fill in the credentials. The host starts the server itself, as a child process that talks over
stdin and stdout: it listens on no port, and \`npm start\` is only for trying it out. Run
\`npm install\` here first.
`;return{"manifest.json":JSON.stringify(e,null,2),"server.ts":iu,"runtime.js":su,...n&&t.workflowRuntime?{"workflow-runtime.js":t.workflowRuntime}:{},"package.json":JSON.stringify(a,null,2),"README.md":d,"mcp.json":i.claudeDesktopConfig}}var lu=(()=>{let e=new Uint32Array(256);for(let t=0;t<256;t++){let r=t;for(let n=0;n<8;n++)r=r&1?3988292384^r>>>1:r>>>1;e[t]=r>>>0}return e})();function cu(e){let t=4294967295;for(let r=0;r<e.length;r++)t=lu[(t^e[r])&255]^t>>>8;return(t^4294967295)>>>0}function uu(e,t={}){let r=[],n=cn(e,{...t,onProblem:o=>r.push(o)});return{manifest:n,files:au(n,t),budget:(function(o){let s=o?.tools||[],i=o?.resources||[],a=0,l=0;for(let c of s)a+=Math.ceil((c.name.length+(c.description||"").length+JSON.stringify(c.inputSchema||{}).length)/4),a+=25,c.annotations?.readOnlyHint||l++;for(let c of i)a+=Math.ceil((c.name.length+(c.description||"").length+c.uri.length)/4)+20;let p=[];return a>5e3&&p.push(`Context overhead (~${a.toLocaleString()} tokens/turn) is high. Consider hiding unused operations with x-internal: true.`),s.length>30&&p.push(`${s.length} tools exceeds the recommended limit of 30 tools per agent to prevent model paralysis.`),{totalTools:s.length,totalResources:i.length,estimatedTokens:a,consequentialCount:l,warnings:p}})(n),hostConfig:di(n.server.name,{env:pi(n),serverPath:t.serverPath}).claudeDesktopConfig,problems:r}}var or="rapidoc.flow",$i=1,un=" \u203A ";function pu(e){let t=e;if(typeof e=="string")try{t=JSON.parse(e)}catch{throw Error("not JSON: expected the report.json or run.har of rapidoc flow run")}if(t?.reportFormat==="CTRF"&&Array.isArray(t.results?.tests))return(function(r){let n=r.results,o=n.extra?.[or];if(!o||typeof o!="object")throw Error(`this CTRF report was not written by rapidoc flow run (it has no "${or}" fields)`);if(o.formatVersion>$i)throw Error(`this report was written by a newer rapidoc (format ${o.formatVersion}, this one reads ${$i}): update rapidoc to show it`);let s=n.tests.map(i=>{let a={},l=[];for(let u of i.steps||[]){if(!u||typeof u.name!="string"||!u.name)continue;let d=u.extra?.[or]||{},g=Array.isArray(d.attempts)?d.attempts:[];u.name.includes(un)||(a[u.name]={status:u.status,attempts:g.length});for(let h of g)l.push({stepId:u.name,attempt:h.attempt,outcome:h.result==="passed"?"success":"failure",...h.request&&{request:h.request},...h.response&&{response:h.response},...pn(h.checks)&&{failedCriterion:pn(h.checks)},...h.action&&{action:h.action},...h.outputs&&{outputs:h.outputs},...d.operation?.source&&{source:d.operation.source},...d.calls&&{workflow:d.calls},...typeof h.durationMs=="number"&&{durationMs:h.durationMs},order:[Date.parse(h.startedAt)||0,+!d.calls,h.harEntry??l.length]})}l.sort((u,d)=>u.order[0]-d.order[0]||u.order[1]-d.order[1]||u.order[2]-d.order[2]);for(let u of l)delete u.order;let p=new Set;for(let u=0;u<l.length;){let d=l[u],g=`${d.stepId}${un}`,h=u;if(d.workflow&&!p.has(d))for(;l[h+1]?.stepId.startsWith(g);)h++;h===u?u++:(p.add(d),l.splice(h,0,...l.splice(u,1)))}let c=i.extra?.[or]||{};return{file:i.filePath||i.suite?.[0]||"",workflowId:i.name,status:i.rawStatus==="error"?"error":i.status,...i.message&&{message:i.message},...i.parameters&&{inputs:i.parameters},...c.outputs&&{outputs:c.outputs},steps:a,log:l}});return{format:"ctrf",tool:[n.tool?.name,n.tool?.version].filter(Boolean).join(" "),...n.summary?.start&&{start:n.summary.start},mocked:o.mocked||[],runs:s}})(t);if(Array.isArray(t?.log?.entries))return(function(r){let n=new Map;if(r.log.entries.length&&!r.log.entries.some(i=>i?._workflowId))throw Error("this HAR was not written by rapidoc flow run (its entries name no workflow or step)");for(let i of r.log.entries){if(!i?._workflowId||typeof i._stepId!="string"||!i._stepId)continue;let a=i.pageref||i._workflowId;n.has(a)||n.set(a,[]),n.get(a).push(i)}let o=[...n].map(([i,a])=>{let l=i.lastIndexOf("#"),p={},c=a.filter((d,g)=>{let h=a[g+1];return!(h&&h._stepId===d._stepId&&(h._attempt||1)===(d._attempt||1))}).map(d=>{let g=d._result==="passed"?"success":"failure",h=g==="success"?"passed":"failed",y=d._stepId.indexOf(un);if(y<0)p[d._stepId]={status:h,attempts:(p[d._stepId]?.attempts||0)+1};else{let f=d._stepId.slice(0,y);p[f]={status:h,attempts:1}}let m=pn(d._checks);return{stepId:d._stepId,attempt:d._attempt||1,outcome:g,...d.time>=0&&{durationMs:Math.round(d.time)},request:{method:d.request?.method,url:d.request?.url,headers:Si(d.request?.headers),...d.request?.postData?.text!==void 0&&{body:Ai(d.request.postData.text)}},...d.response?.status>0&&{response:{status:d.response.status,headers:Si(d.response.headers),body:(function(f){if(f&&f.text!==void 0)return f.encoding==="base64"?`(${f.mimeType||"binary"}, base64)`:Ai(f.text)})(d.response.content)}},...m&&{failedCriterion:m},...d._source&&{source:d._source}}}),u=c.at(-1);return{file:l>0?i.slice(0,l):"",workflowId:a[0]._workflowId,status:u?.outcome==="success"?"passed":"failed",steps:p,log:c}}),s=Date.parse(r.log.pages?.[0]?.startedDateTime||"");return{format:"har",tool:[r.log.creator?.name,r.log.creator?.version].filter(Boolean).join(" "),...Number.isFinite(s)&&{start:s},mocked:[],runs:o}})(t);throw Error("expected the report.json (CTRF) or run.har of rapidoc flow run")}function du(e,t,r=""){let n=(e?.runs||[]).filter(a=>a.workflowId===t),o=r?xi(r):[];if(!o.length)return n[0]||null;let s=null,i=-1;for(let a of n){let l=0;if(a.file){let p=xi(a.file);for(;l<p.length&&l<o.length&&p[p.length-1-l]===o[o.length-1-l];)l++;if(l<1)continue}l>i&&([s,i]=[a,l])}return s}function xi(e){let t=String(e);try{t=decodeURIComponent(new URL(t,"file:///").pathname)}catch{}return t.split(/[\\/]/).filter(r=>r&&r!=="."&&r!=="..")}function pn(e){let t=(e||[]).find(r=>r&&r.passed===!1&&r.severity!=="warn");return t?t.message||t.check:""}function Si(e){let t={};for(let r of e||[])r?.name&&(t[r.name]=r.value);return t}function Ai(e){if(typeof e!="string"||!e)return e;try{return JSON.parse(e)}catch{return e}}function fu(e,t){if(typeof t!="string")return t;let r=(function(n){let o=Array.isArray(n)?n[0]:n;return typeof o=="string"?o.split("|")[0].trim():""})(e);if(r==="integer"||r==="number"){let n=Number(t);return t.trim()!==""&&Number.isFinite(n)?n:t}if(r==="boolean")return t==="true"||t!=="false"&&t;if(r==="object"||r==="array")try{return JSON.parse(t)}catch{return t}return t}function hu(e){return(e?.sourceDescriptions||[]).filter(t=>t?.name&&(!t.type||t.type==="openapi"))}var It=class extends Error{constructor(e,t){super(t.cause?.message||e),this.name="SourceLoadError",this.kind=e,this.description=t.description,this.location=t.location,this.from=t.from,this.cause=t.cause}};function mu(){let e=new Map,t=new Set,r=[];return{sources:r,has:n=>e.has(n),nameOf:n=>e.get(n),reserve(n,o){t.add(n),o&&e.set(o,n)},add(n,o,s,i=""){let a=n;t.has(a)&&(a=`${i}_${n}`);for(let l=2;t.has(a);l++)a=`${i}_${n}_${l}`;return t.add(a),e.set(o,a),r.push({name:a,location:o,spec:s}),a}}}async function gu(e,t,r,n,o={}){let s={};for(let i of hu(e)){let a=o.overrides?.[i.name]||n.resolve(String(i.url||""),t),l;if(r.has(a))s[i.name]=r.nameOf(a);else{try{l=await n.readSpec(a,i)}catch(p){throw new It("openapi",{description:i,location:a,cause:p})}s[i.name]=r.add(i.name,a,l,o.prefix||"")}}return s}async function Ii(e,t,r,n,o={}){let{chain:s=[],prefix:i=""}=o,a=o.onError||(p=>{throw p}),l={};for(let p of e?.sourceDescriptions||[]){if(!p?.name||p.type!=="arazzo")continue;let c=p.url?n.resolve(String(p.url),t):"",u=i?`${i}_${p.name}`:p.name,d,g;try{if(!p.url)throw new It("arazzo",{description:p,location:"",cause:Error("the source description has no url")});if(s.includes(c)||c===t)throw new It("cycle",{description:p,location:c,from:t});if(s.length>=16)throw new It("depth",{description:p,location:c});try{d=await n.readArazzo(c,p)}catch(y){throw new It("arazzo",{description:p,location:c,cause:y})}g=await gu(d,c,r,n,{prefix:u})}catch(y){a(y);continue}let h=await Ii(d,c,r,n,{chain:[...s,t],prefix:u,onError:o.onError});l[p.name]={arazzo:d,location:c,sourceNames:g,arazzoSources:h}}return l}function H(e,t,r,n){var o=arguments.length,s=o<3?t:n===null?n=Object.getOwnPropertyDescriptor(t,r):n,i;if(typeof Reflect=="object"&&typeof Reflect.decorate=="function")s=Reflect.decorate(e,t,r,n);else for(var a=e.length-1;a>=0;a--)(i=e[a])&&(s=(o<3?i(s):o>3?i(t,r,s):i(t,r))||s);return o>3&&s&&Object.defineProperty(t,r,s),s}var yu=0,wu=50,_e=e=>(e?.sourceDescriptions||[]).filter(t=>t?.name&&t?.url&&(!t.type||t.type==="openapi")),dn=[1,1.5,.5],bu=P`<svg class="flow-tally-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`,Je={passed:{mark:"\u2713",label:"Passed"},failed:{mark:"\u2717",label:"Failed"},error:{mark:"\u26A0\uFE0E",label:"Could not run"},skipped:{mark:"\u2013",label:"Skipped"},notrun:{mark:"\u25CB",label:"Not in the report"}},D=class extends gt{static{this.styles=[oa,ua,sa,Ot(Nn),Ot(".rf-anim-end-at .rf-anim-end{transform-box:fill-box;transform-origin:center;animation:rf-end-pop .25s ease-out}@keyframes rf-end-pop{from{transform:scale(.3);opacity:0}}@media (prefers-reduced-motion:reduce){.rf-anim-end-at .rf-anim-end{animation:none}}.rf-anim-btn{pointer-events:auto;cursor:pointer;outline:none}.rf-anim-chip.rf-anim-btn text{font-size:12px}.rf-anim-icon{fill:var(--rf-chip)}.rf-anim-seg-fill,.rf-anim-start-btn.rf-chip-passed .rf-anim-seg{fill:color-mix(in srgb,var(--green) 32%,var(--card));stroke:none}.rf-anim-start-btn.rf-chip-passed:hover .rf-anim-seg{fill:color-mix(in srgb,var(--green) 44%,var(--card))}.rf-anim-btn tspan{transition:fill .2s linear}.rf-anim-btn tspan.rf-on{fill:var(--green)}@media (prefers-reduced-motion:reduce){.rf-anim-btn tspan{transition:none}}.rf-anim-seg{fill:color-mix(in srgb,var(--rf-chip) 14%,var(--card))}.rf-anim-btn:hover .rf-anim-seg{fill:color-mix(in srgb,var(--rf-chip) 26%,var(--card))}.rf-anim-btn:focus-visible .rf-anim-seg{stroke:var(--ring);stroke-width:2}.rf-anim-seg-line{fill:none;stroke:var(--muted-foreground);stroke-opacity:.6;pointer-events:none}"),Rt`:host{color:var(--foreground);background:var(--background);font-family:var(--font-sans);font-size:var(--font-size-regular);line-height:var(--line-height);padding:1rem 1.25rem;display:block}slot[name=header],slot[name=footer]{display:block}.flow-doc{background:var(--muted);border:3px solid var(--border);border-radius:var(--radius);margin-bottom:1rem;overflow:hidden}.flow-doc-url{background:var(--background);padding:.5rem}.flow-doc-url+.flow-sources{border-top:1px solid var(--border)}.flow-url{gap:.5rem;display:flex}.flow-sources{font-size:var(--font-size-small);padding:.5rem .75rem}.flow-doc-title{font-size:var(--font-size-small);letter-spacing:.04em;text-transform:uppercase;color:var(--muted-foreground);margin:0 0 .375rem;font-weight:400}.flow-sources dl{grid-template-columns:max-content 1fr;gap:.125rem 1.25rem;margin:0;display:grid}.flow-sources dt{color:var(--foreground)}.flow-sources dd{overflow-wrap:anywhere;min-width:0;color:var(--muted-foreground);font-family:var(--font-mono);margin:0}.flow-src-type{margin-right:.5rem}.flow-doc-pair{background:var(--background)}.flow-pair{font-size:var(--font-size-small);grid-template-columns:max-content minmax(0,1fr);align-items:center;gap:.375rem 1rem;margin:0;padding:.5rem .75rem;display:grid}.flow-pair dt{font-size:var(--font-size-xs);letter-spacing:.04em;text-transform:uppercase;color:var(--muted-foreground)}.flow-pair dd{overflow-wrap:anywhere;min-width:0;color:var(--foreground);font-family:var(--font-mono);margin:0}.flow-pair .flow-src-type{color:var(--muted-foreground)}.flow-pair-box{font-family:var(--font-sans)}.flow-url input{flex:auto;min-width:0}.flow-url input:autofill,.flow-url input:-webkit-autofill{-webkit-text-fill-color:var(--foreground);caret-color:var(--foreground);box-shadow:0 0 0 100vmax var(--input-background) inset;transition:background-color 9999s}.flow-url input:autofill,.flow-url input:autofill{-webkit-text-fill-color:var(--foreground);caret-color:var(--foreground);box-shadow:0 0 0 100vmax var(--input-background) inset;transition:background-color 9999s}.flow-url-error{color:var(--destructive);font-size:var(--font-size-small);margin:.5rem 0 0}.flow-source{color:var(--muted-foreground);font-size:var(--font-size-small);overflow-wrap:anywhere;margin:0}.flow-source-label{font-size:var(--font-size-xs);letter-spacing:.04em;text-transform:uppercase}.flow-source-url{color:var(--foreground);font-family:var(--font-mono);margin-left:1rem}.flow-header{margin-bottom:.75rem}.flow-layout{container-type:inline-size}.flow-layout-grid{grid-template-columns:minmax(11rem,15rem) minmax(0,1fr);align-items:start;gap:1.25rem;display:grid}.flow-layout .flow-picker{display:none}@container (width<=720px){.flow-layout-grid{display:block}.flow-layout .flow-list{display:none}.flow-layout .flow-picker{display:inline-flex}}.flow-list{border:1px solid var(--border);border-radius:var(--radius);background:var(--card);max-height:calc(100vh - 1rem);position:sticky;top:.5rem;overflow-y:auto}.flow-list-head{z-index:1;background:color-mix(in srgb, var(--card) 72%, transparent);backdrop-filter:blur(10px)saturate(1.4);border-bottom:1px solid color-mix(in srgb, var(--foreground) 22%, var(--border));position:sticky;top:0}.flow-list ol{margin:0;padding:.25rem 0;list-style:none}.flow-list-heading{font-size:var(--font-size-xs);letter-spacing:.04em;text-transform:uppercase;color:var(--muted-foreground);margin:0;padding:.625rem .75rem .375rem calc(.75rem + 2px);font-weight:600}.flow-list-count{background:var(--muted);font-variant-numeric:tabular-nums;border-radius:999px;margin-left:.25rem;padding:0 .375rem}.flow-list-item{width:100%;color:var(--foreground);font:inherit;font-size:var(--font-size-small);text-align:left;cursor:pointer;background:0 0;border:0;border-left:2px solid #0000;border-radius:0;grid-template-columns:1.1em auto minmax(0,1fr);column-gap:.375rem;padding:.375rem .75rem;display:grid}.flow-list-item:hover{background:var(--muted)}.flow-list-item[aria-current=true]{border-left-color:var(--primary);background:var(--muted);font-weight:600}.flow-list-number{color:var(--muted-foreground);font-variant-numeric:tabular-nums;grid-area:1/2;font-weight:400}.flow-list-name,.flow-list-id{overflow-wrap:anywhere;grid-column:3}.flow-list-id{font-family:var(--font-mono);font-size:var(--font-size-xs);color:var(--muted-foreground);font-weight:400}.flow-list-result{color:var(--muted-foreground);grid-area:1/1;font-weight:700}.flow-tally{font-size:var(--font-size-small);color:var(--muted-foreground);flex-wrap:wrap;gap:.25rem .625rem;display:inline-flex}.flow-tally.stacked{padding:0 .75rem .5rem calc(.75rem + 2px);display:block}.flow-tally.stacked>span{display:block}.flow-tally-label{font-weight:600}.flow-tally-file{align-items:baseline;gap:.375rem;display:inline-flex}.flow-tally-name{font-family:var(--font-mono);color:var(--foreground);overflow-wrap:anywhere}.flow-tally-icon{fill:none;stroke:currentColor;stroke-width:2px;stroke-linecap:round;stroke-linejoin:round;flex:none;align-self:center;width:1em;height:1em}.flow-tally-time{font-size:var(--font-size-xs);font-variant-numeric:tabular-nums}.flow-tally.stacked .flow-tally-file{grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:.375rem;margin-top:.125rem;display:grid}.flow-tally.stacked .flow-tally-time{grid-column:2}.flow-tally-results{margin:.25rem 0 0;padding:0 0 0 1rem;list-style:none}.flow-tally-mark{width:1.25em;font-weight:700;display:inline-block}.flow-tally-part.passed{color:var(--green)}.flow-tally-part.failed{color:var(--destructive)}.flow-tally-part.error{color:var(--orange)}.flow-not-run{color:var(--muted-foreground);flex-wrap:wrap;align-items:center;gap:.5rem;margin:.75rem 0;display:flex}.run-report-status.notrun{border:1px solid var(--border);color:var(--muted-foreground);background:0 0}.flow-list-result.passed{color:var(--green)}.flow-list-result.failed{color:var(--destructive)}.flow-list-result.error{color:var(--orange)}.flow-back{text-transform:none;margin-bottom:.5rem}.flow-toolbar{flex-wrap:wrap;align-items:center;gap:.5rem 1rem;display:flex}.flow-title{font-size:var(--h4-font-size);font-weight:var(--heading-weight);color:var(--heading-color);margin:.75rem 0 0}.flow-toolbar .flow-title{margin:0}.flow-picker{align-items:center;gap:.625rem;display:inline-flex}.flow-picker-label{font-size:var(--font-size-small);letter-spacing:.04em;text-transform:uppercase;color:var(--muted-foreground)}.flow-id{font-family:var(--font-mono);font-size:var(--font-size-small);color:var(--muted-foreground)}.flow-controls{flex-wrap:wrap;align-items:center;gap:.5rem;margin-left:auto;display:flex}.flow-stage{position:relative;container-type:inline-size}.flow-stage.has-view-picker .flow-diagram{padding-top:clamp(0px, (var(--flow-width) + 6.5rem - 100cqw) * 999, 2.25rem)}.view-picker{top:0;left:min(var(--flow-width) + 1rem, 100% - 5.5rem);z-index:1;width:5.5rem;display:inline-flex;position:absolute}.view-picker .btn{flex:1;padding:.3rem 0}.view-picker svg{fill:none;stroke:currentColor;stroke-width:1.25px;stroke-linecap:round;stroke-linejoin:round;width:1rem;height:1rem}.view-picker .btn{border-radius:0;font-weight:400}.view-picker .btn:first-child{border-top-left-radius:var(--radius);border-bottom-left-radius:var(--radius)}.view-picker .btn:last-child{border-top-right-radius:var(--radius);border-bottom-right-radius:var(--radius)}.view-picker .btn+.btn{margin-left:-1px}.view-picker .btn:hover{border-color:var(--input)}.view-picker .btn:active{transform:none}.view-picker .btn:focus-visible{z-index:1;position:relative}.view-picker .btn{color:var(--muted-foreground)}.view-picker .btn[aria-pressed=true]{color:var(--primary);background:color-mix(in srgb, var(--primary) 14%, transparent)}.flow-description{color:var(--muted-foreground);font-size:var(--font-size-description);margin:.25rem 0 0}.flow-diagram{overflow-x:auto}.flow-anim{font-size:var(--font-size-small);color:var(--muted-foreground);flex-direction:column;align-items:flex-start;gap:.2rem;line-height:1.3;display:flex}.flow-anim-under{align-items:flex-end}.flow-anim-under .flow-anim-head{border-bottom:0;padding-bottom:0}.flow-anim-empty{font-size:var(--font-size-small);color:var(--muted-foreground);margin:.25rem 0}.flow-sr{clip-path:inset(50%);white-space:nowrap;width:1px;height:1px;position:absolute;overflow:hidden}.flow-anim-head{border-bottom:1px solid var(--border);align-items:baseline;gap:.5em;padding-bottom:.2rem;display:flex}.flow-anim-label{letter-spacing:.08em;text-transform:uppercase;cursor:help;font-size:.6875rem;font-weight:600}.flow-anim-caption{-webkit-line-clamp:3;line-clamp:3;overflow-wrap:anywhere;-webkit-box-orient:vertical;display:-webkit-box;overflow:hidden}.flow-anim-text{color:var(--foreground)}.flow-anim-count{font-variant-numeric:tabular-nums;font-size:.6875rem}.flow-anim-count:empty{display:none}.flow-anim-pointer{z-index:2;border:1px solid var(--primary);background:var(--background);color:var(--foreground);font:inherit;font-size:var(--font-size-small);cursor:pointer;white-space:nowrap;text-overflow:ellipsis;border-radius:999px;max-width:min(32rem,90vw);padding:.25rem .6rem;animation:.2s ease-out flow-anim-fade;position:fixed;overflow:hidden;transform:translate(-50%)}@media (prefers-reduced-motion:reduce){.flow-anim-pointer{animation:none}}.flow-anim-pointer[data-edge=right]{transform:translate(-100%)}.flow-anim-pointer[data-edge=left]{transform:none}.flow-anim-pointer[hidden]{display:none}@keyframes flow-anim-fade{0%{opacity:0}}.rf-anim-dot{fill:var(--primary);stroke:var(--background);stroke-width:2px;filter:drop-shadow(0 0 4px var(--primary));pointer-events:none}.rf-svg.rf-anim-on .rf-node.rf-anim-running>.rf-box{stroke:var(--primary);stroke-width:2px;filter:drop-shadow(0 0 6px color-mix(in srgb, var(--primary) 55%, transparent))}.rf-svg.rf-anim-on .rf-node.rf-anim-passed>.rf-box{stroke:var(--green);stroke-width:2px}.rf-svg.rf-anim-on .rf-node.rf-anim-failed>.rf-box{stroke:var(--destructive);stroke-width:2px}.rf-node.rf-anim-running .rf-criteria,.rf-node.rf-anim-passed .rf-criteria,.rf-node.rf-anim-failed .rf-criteria{visibility:hidden}.rf-svg.rf-anim-on :is(.rf-seq,.rf-goto){opacity:.35}.rf-svg.rf-anim-on :is(.rf-seq,.rf-goto).rf-anim-lit{opacity:1;stroke-width:2.25px}.rf-svg.rf-anim-on .rf-node.rf-step.rf-selected>.rf-box{stroke:var(--foreground);stroke-width:2px}.rf-svg.rf-anim-paused .rf-anim-chips{opacity:.4}.rf-svg.rf-anim-paused .rf-anim-dot{fill-opacity:.4;stroke-opacity:.4;filter:none}.rf-svg.rf-anim-on.rf-anim-paused .rf-node.rf-anim-running>.rf-box{filter:none;stroke-opacity:.5}.flow-message{color:var(--muted-foreground);font-size:var(--font-size-description)}.flow-problems{font-size:var(--font-size-small);color:var(--destructive);margin:.75rem 0 0;padding-left:1.25rem}.flow-run{font-size:var(--font-size-description);margin-top:1rem}.flow-run h3{font-size:var(--h5-font-size);font-weight:var(--heading-weight);color:var(--heading-color);margin:1rem 0 .5rem}.flow-run h4{font-size:var(--font-size-small);font-weight:var(--heading-weight);color:var(--muted-foreground);margin:.5rem 0 .25rem}.run-log-note{font-weight:400}.flow-run pre{background:var(--muted);border-radius:var(--radius);font-family:var(--font-mono);font-size:var(--font-size-small);white-space:pre-wrap;word-break:break-word;border:0;margin:0;padding:.5rem;overflow-x:auto}.flow-run .muted{color:var(--muted-foreground)}.run-inputs{border:1px solid var(--border);border-radius:var(--radius);background:var(--card);margin:0 0 .75rem;padding:.5rem .75rem;container-type:inline-size}.run-inputs h3{font-size:var(--font-size-small);font-weight:var(--heading-weight);color:var(--muted-foreground);margin:.25rem 0 .5rem}.run-inputs p{margin:.25rem 0 .5rem}.run-field{font-size:var(--font-size-small);grid-template-columns:minmax(8rem,14rem) minmax(0,1fr);align-items:center;column-gap:1rem;margin:.5rem 0;display:grid}.run-field-label{text-align:right;flex-direction:column;min-width:0;display:flex}.run-field-name,.run-field-type{overflow-wrap:anywhere;margin:1px 0;line-height:1.35}.run-field-name{color:var(--foreground);font-family:var(--font-mono)}.run-field-type{color:var(--muted-foreground);font-family:var(--font-sans)}.run-field-required{color:var(--destructive)}.run-inputs .run-field :is(input,select){font-family:var(--font-mono);min-width:0;padding:.75em;line-height:1.25}@container (width<=28rem){.run-field{grid-template-columns:minmax(0,1fr);row-gap:.25rem}.run-field-label{text-align:start;flex-flow:wrap;gap:.5rem}}.run-mock{border:1px solid var(--input);border-radius:var(--radius);background:var(--card);margin-top:.75rem}.run-mock>summary{border-radius:var(--radius);font-weight:600}.run-mock>summary:hover{background:color-mix(in srgb, var(--card) 88%, var(--foreground))}.run-mock[open]>summary{border-bottom-right-radius:0;border-bottom-left-radius:0}.run-mock summary .muted{margin-left:.5rem;font-weight:400}.run-mock>:not(summary){margin-left:.75rem;margin-right:.75rem}.run-mock>:last-child{margin-bottom:.75rem}.run-mock-rows{margin-top:.25rem}.run-inputs p.run-mock-help{max-width:48rem;font-size:var(--font-size-small);margin:.5rem .75rem .25rem}.run-target{font-size:var(--font-size-small);flex-wrap:wrap;align-items:baseline;gap:.25rem .75rem;margin:.75rem 0 0;display:flex}.run-target-source{align-items:baseline;gap:.375rem;min-width:0;display:inline-flex}.run-target-url{font-family:var(--font-mono);overflow-wrap:anywhere}.run-actions{justify-content:flex-end;gap:.5rem;margin-top:.75rem;display:flex}.run-trace{margin:0;padding:0;list-style:none}.run-trace li{border:1px solid var(--border);border-radius:var(--radius);background:var(--card);margin-bottom:.375rem}.run-trace li.trace-failure{border-color:var(--destructive)}.run-head{justify-content:space-between;align-items:center;gap:.75rem;display:flex}.run-report-note{flex-wrap:wrap;align-items:center;gap:.5rem;margin:0 0 .75rem;display:flex}.run-report-status{border-radius:var(--radius);text-transform:uppercase;color:var(--background);background:var(--muted-foreground);padding:.1rem .5rem;font-size:.75rem;font-weight:600}.run-report-status.passed{background:var(--green)}.run-report-status.failed{background:var(--destructive)}.run-report-status.error{background:var(--orange)}.run-mock>summary{cursor:pointer;flex-wrap:wrap;align-items:baseline;gap:.25rem .75rem;padding:.375rem 2.75rem .375rem .75rem;list-style:none;display:flex;position:relative}.run-trace summary::-webkit-details-marker,.run-mock>summary::-webkit-details-marker{display:none}.run-mock>summary:after{content:"+";border:1px solid var(--input);width:1.25em;height:1.25em;color:var(--muted-foreground);font-family:var(--font-mono);font-size:var(--font-size-small);border-radius:3px;justify-content:center;align-items:center;line-height:1;display:flex;position:absolute;top:.5rem;right:.75rem}.run-mock[open]>summary:after{content:"−"}.run-mock>summary:hover:after{color:var(--foreground);border-color:var(--muted-foreground)}.run-log-head{justify-content:space-between;align-items:center;gap:.5rem;margin:.75rem 0 .375rem;display:flex}.run-log-head h4{margin:0}.log-toggle{font-size:var(--font-size-xs);padding:2px 8px;font-weight:400}.run-trace summary{cursor:pointer;grid-template-columns:1.75em 9em minmax(0,1fr) 5.5em 4.25em 1em 1.25em;align-items:center;gap:.625rem;padding:.375rem .75rem;list-style:none;display:grid}.run-trace summary>span{white-space:nowrap;text-overflow:ellipsis;min-width:0;overflow:hidden}.run-trace details[open]>summary{grid-template-columns:1.75em minmax(0,1fr) auto 4.25em 1em 1.25em;grid-template-areas:"seq step status time outcome expander"".request request request request request";align-items:start;row-gap:.125rem}.run-trace details[open]>summary>span{white-space:normal;overflow-wrap:anywhere;overflow:visible}.run-trace details[open]>summary>.trace-seq{grid-area:seq}.run-trace details[open]>summary>.trace-step{grid-area:step}.run-trace details[open]>summary>.trace-request{grid-area:request}.run-trace details[open]>summary>.trace-status{grid-area:status}.run-trace details[open]>summary>.trace-time{grid-area:time}.run-trace details[open]>summary>.trace-outcome{grid-area:outcome}.run-trace details[open]>summary>.trace-expander{grid-area:expander}.run-trace details[open]>summary>.trace-request:empty{display:none}.trace-seq{color:var(--muted-foreground);font-variant-numeric:tabular-nums}.trace-status{font-variant-numeric:tabular-nums}.trace-time{text-align:right;color:var(--muted-foreground);font-size:var(--font-size-small);font-variant-numeric:tabular-nums}.trace-outcome{text-align:center;font-weight:700}.trace-expander{border:1px solid var(--input);width:1.25em;height:1.25em;color:var(--muted-foreground);font-family:var(--font-mono);font-size:var(--font-size-small);border-radius:3px;justify-content:center;align-items:center;line-height:1;display:flex}.trace-expander:before{content:"+"}.run-trace details[open] .trace-expander:before{content:"−"}.run-trace summary:hover .trace-expander{color:var(--foreground);border-color:var(--muted-foreground)}.trace-check-failed{color:var(--destructive);font-weight:600}.trace-detail{flex-wrap:wrap;align-items:baseline;gap:.25rem .75rem;margin:.5rem .75rem 0;display:flex}.run-trace details[open] summary,.run-mock[open]>summary{border-bottom:1px solid var(--border)}.run-trace details>:not(summary){margin-left:.75rem;margin-right:.75rem}.run-trace details>pre:last-child{margin-bottom:.75rem}.trace-step{font-weight:600}.trace-request{font-family:var(--font-mono);font-size:var(--font-size-small);color:var(--muted-foreground)}.trace-success .trace-outcome{color:var(--green)}.trace-failure .trace-outcome,.run-problem,.run-error{color:var(--destructive)}.flow-run pre.run-error{border-radius:var(--radius);background:var(--input-background);margin-top:.5rem;padding:.75rem}.flow-problems .warning{color:var(--muted-foreground)}code,pre{font-family:var(--font-mono);font-size:var(--font-size-small)}`]}connectedCallback(){super.connectedCallback(),this.theme=Un(this.theme).theme,this.getAttribute("theme")||this.setAttribute("theme",this.theme),"dark, light, system, auto,".includes(`${this.colorScheme},`)||(this.colorScheme="dark"),this.getAttribute("color-scheme")||this.setAttribute("color-scheme",this.colorScheme),Mn(this,this.theme),this.animator.connect(),this.doc&&(this.watchElements(),this.useElementSpecs())}disconnectedCallback(){super.disconnectedCallback(),this.runAbort?.abort(),this.unwatchElements(),this.animator.disconnect()}constructor(){super(),this.arazzoUrl="",this.allowArazzoUrlLoad="false",this.openapiUrl="",this.for="",this.workflowId="",this.workflowPicker="dropdown",this.showInfo="true",this.updateRoute="false",this.view="expanded",this.showViewPicker="false",this.showSourcePanel="false",this.theme=gr,this.colorScheme="dark",this.allowTry="true",this.serverUrl="",this.serverIsMock="false",this.reportUrl="",this.allowReportDrop="false",this.mcp="false",this.mcpServerName="",this.animate="",this.animateStart="visible",this.animateLoop="1",this.animateSpeed="1",this.animateControls="true",this.doc=null,this.sources=new Map,this.problems=[],this.loading=!1,this.loadError="",this.selectedStepId="",this.animEmpty=!1,this.animSingle=!1,this.animKey="",this.animStoppedByRun=!1,this.animator=new Ja(this,{reveal:e=>this.scrollToCenter(e.getBoundingClientRect()),onVisible:()=>{this.animateStart==="visible"&&this.animator.state==="idle"&&(this.animStoppedByRun||this.animator.play())},onStep:e=>this.emit("animate-step",{workflowId:this.animator.path?.workflowId||"",stepId:e.stepId,attempt:e.attempt,outcome:e.outcome,path:e.variant}),onVariant:e=>this.emit("animate-path",e),onEnd:e=>this.emit("after-animate",{loops:e})}),this.specObjects=new Map,this.arazzoSources={},this.importedSpecs=new Map,this.openedFrom=[],this.pendingWorkflow="",this.followingStep=!1,this.runState="idle",this.revealRunOutput=!1,this.runInputs={},this.statusCodes={},this.hooks=null,this.manualCredentials={},this.runningStepId="",this.trace=[],this.entryOpen=new Map,this.runResult=null,this.runSentInputs=null,this.runProblem="",this.report=null,this.reportAside=!1,this.reportName="",this.reportRun=null,this.reportError="",this.recordedRuns=null,this.loadId=0,this.followArazzo=!1,this.awaited=new Map,this.beforeBoxLoad=null,this.skipLoad=!1,this.givenDocs=new Map,this.handedOver=new WeakMap,this.handedDocs=new WeakMap,this.boxError="",this.boxValue=null,this.runAbort=null,this.watched=[],this.paired=new Map,this.pairedSpecs=new Map,this.fetching=new Set,this.unloadable=new Set,this.onSpecLoaded=e=>{this.useElementSpecs(e.currentTarget),this.linkedFocus&&this.showLinkedOperation(e.currentTarget)},this.linkedFocus="",this.mockObserver=null,this.linkedStepId="",this.idPrefix=`rf${++yu}`,this._autoColorScheme=new pa(this),this.mcpCount=null,this.addEventListener("dragover",e=>{this.allowReportDrop==="true"&&e.dataTransfer?.types?.includes("Files")&&(e.preventDefault(),e.dataTransfer.dropEffect="copy")}),this.addEventListener("drop",async e=>{let t=e.dataTransfer?.files?.[0];this.allowReportDrop==="true"&&t&&(e.preventDefault(),this.showReport(await t.text(),t.name))})}showReport(e,t="report"){try{return this.report=pu(e),this.reportName=t,this.reportError="",this.reportAside=!1,!0}catch(r){return this.report=null,this.reportError=`Could not read ${t}: ${r.message}`,!1}}async loadReport(e){if(!e){this.report=null,this.reportError="";return}let t=e.split(/[?#]/)[0].split("/").pop()||e;try{let r=await this.fetchText(new URL(e,document.baseURI).href);this.reportUrl===e&&this.showReport(r,t)}catch(r){if(this.reportUrl!==e)return;this.report=null,this.reportError=`Could not load ${e}: ${r.message}`}}willUpdate(e){(e.has("report")||e.has("reportAside")||e.has("doc")||e.has("workflowId"))&&this.applyReport()}applyReport(){let e=this.report&&!this.reportAside&&this.graph,t=e?this.recordedRunOf(e.workflowId):null;if(!t){this.reportRun&&this.resetRun();return}if(this.runState==="running")return;let r=new Set(this.report.mocked||[]);this.clearLog(),this.reportRun=t,this.runState="done",this.runSentInputs=t.inputs||null,this.trace=t.log.map(n=>({...n,mocked:r.has(n.source)})),this.runResult=t.outputs?{isError:!1,content:[{text:JSON.stringify(t.outputs,null,2)}]}:t.message&&t.status!=="passed"?{isError:!0,content:[{text:t.message}]}:null}runMarks(e){let t={},r={};if(!this.trace.length&&!this.reportRun)return{classes:t,badges:r};let n=new Map,o=new Map;for(let s of this.trace)String(s.stepId).includes(" \u203A ")||(n.set(s.stepId,s.outcome),o.set(s.stepId,(o.get(s.stepId)||0)+1));for(let s of e.steps){let i=s.stepId,a=this.reportRun?.steps?.[i],l=n.get(i),p=a?.status==="skipped"?"skipped":l?l==="success"?"passed":"failed":a?.status==="passed"||a?.status==="failed"?a.status:this.runState==="done"?"skipped":"";p&&(t[i]=[`rf-${p}`]);let c=o.get(i)||0;c>1&&(r[i]=`${c} attempts`)}return{classes:t,badges:r}}updated(e){if(this.revealRunOutput&&this.scrollToRunOutput(),e.has("theme")){let t=Un(this.theme).theme;t!==this.theme&&(this.theme=t),Mn(this,this.theme)}e.has("reportUrl")&&this.loadReport(this.reportUrl),e.has("arazzoUrl")||e.has("openapiUrl")?this.skipLoad?this.skipLoad=!1:this.load():e.has("for")&&(this.doc?this.repair(this.allowArazzoUrlLoad==="true"):this.loading||this.load()),(e.has("sources")||e.has("doc")||e.has("workflowId"))&&this.applyFilters(),this.updateAnimation(e),this.linkedStepId=""}async load(){let e=++this.loadId;if(!this.arazzoUrl){this.doc=null,this.loading=!1;return}this.loading=!0,this.loadError="";let t=this.followArazzo;this.followArazzo=!1,this.followingStep||(this.openedFrom=[],this.pendingWorkflow=""),this.followingStep=!1;try{let r=this.arazzoHref,n=await this.readDocument(r),o=yc(n),s=new Map,i=new Map,a=new Set,l=t||this.allowArazzoUrlLoad==="true",p=this.pairElements(n,r);await Promise.all(_e(n).map(async h=>{if(this.suppliesSpec(n,h.name,p.get(h.name)))return;let y=await this.readSource(n,h,r);y.problem?(a.add(h.name),o.push(y.problem)):(s.set(h.name,Xt(y.openapi)),i.set(h.name,y.openapi))}));let c=mu();for(let h of _e(n))c.reserve(h.name,this.sourceUrl(n,h,r));let u=h=>this.readDocument(h),d=await Ii(n,r,c,{resolve:(h,y)=>new URL(h,y).href,readSpec:u,readArazzo:u},{onError:h=>{let y=h.kind==="cycle"?`it loads ${h.from}, which loads it`:h.kind==="depth"?"Arazzo documents load each other more than 16 deep":h.message;o.push({level:"warning",path:`sourceDescriptions.${h.description.name}`,message:`could not load ${h.description.url||h.description.name}: ${y}`})}});if(e!==this.loadId)return;this.boxError="",this.boxValue=null,this.beforeBoxLoad=null,this.doc=n,this.sources=s,this.specObjects=i,this.arazzoSources=d,this.importedSpecs=new Map(c.sources.map(h=>[h.name,h.spec])),this.problems=o,this.unloadable=a;let g=this.updateRoute==="true"&&!t?this.readRoute():null;g?.workflow&&this.workflowIds.includes(g.workflow)&&(this.workflowId=g.workflow),this.pendingWorkflow&&this.workflowIds.includes(this.pendingWorkflow)&&(this.workflowId=this.pendingWorkflow),this.pendingWorkflow="",this.resetRun(),t&&(this.selectedStepId="",this.writeRoute()),this.emit("after-load",{doc:n,problems:o}),await this.repair(l),g?.step&&e===this.loadId&&await this.showLinkedStep(g.step)}catch(r){if(e!==this.loadId)return;let n=this.beforeBoxLoad;if(this.beforeBoxLoad=null,t&&this.doc&&n){this.boxValue=this.arazzoUrl,this.boxError=`Could not load ${this.arazzoUrl}: ${r.message}. Still showing ${n.arazzoUrl}.`,this.skipLoad=n.arazzoUrl!==this.arazzoUrl||n.openapiUrl!==this.openapiUrl,this.arazzoUrl=n.arazzoUrl,this.workflowId=n.workflowId,this.openapiUrl=n.openapiUrl;return}this.doc=null,this.loadError=r.message}finally{e===this.loadId&&(this.loading=!1)}}async fetchText(e){let t=await fetch(e);if(!t.ok)throw Error(`${t.status} ${t.statusText}`);return t.text()}async readDocument(e){return this.givenDocs.has(e)?this.givenDocs.get(e):Yr(await this.fetchText(e))}async loadArazzo(e,t={}){let r=Yr(e),n=String(t.url??"").trim()||"arazzo.yaml",o=new URL(n,document.baseURI).href,s=new Map;for(let a of Array.isArray(r.sourceDescriptions)?r.sourceDescriptions:[]){if(!a?.name||typeof a.url!="string")continue;let l=a.type==="arazzo"?new URL(a.url,o).href:this.sourceUrl(r,a,o);s.set(a.name,l)}let i=new Map([[o,r]]);for(let[a,l]of Object.entries(t.sources??{}))i.set(s.get(a)??new URL(a,o).href,Yr(l));this.givenDocs=i,this.skipLoad=this.arazzoUrl!==n,this.arazzoUrl=n,await this.load()}handOver(e,t){let r=this.givenDocs.get(t),n=e.tagName==="RAPI-DOC-MINI";r?(this.handedDocs.set(e,r),n&&this.handedOver.set(e,t),e.loadSpec?.(structuredClone(r),{url:t})):(this.handedOver.delete(e),this.handedDocs.delete(e),n?e.setAttribute("spec-url",t):e.loadSpec?.(t))}showsSource(e,t){let r=this.givenDocs.get(t);return r&&this.handedDocs.get(e)!==r?!1:this.elementSpecUrl(e)===t||this.handedOver.get(e)===t}get arazzoDocument(){return this.doc}get workflowRuntimeSource(){return yo}get arazzoHref(){return this.arazzoUrl?new URL(this.arazzoUrl,document.baseURI).href:""}get workflowIds(){return(this.doc?.workflows||[]).map(e=>e?.workflowId).filter(Boolean)}get graph(){if(!this.doc)return null;let e=this.workflowIds,t=e.includes(this.workflowId)?this.workflowId:e[0];return Fs(this.doc,t,{sources:this.sources})}forElements(){let e=this.getRootNode();return String(this.for||"").split(/\s+/).filter(Boolean).map(t=>e.getElementById?.(t)||document.getElementById(t)).filter(Boolean)}watchElements(){let e=this.forElements();if(!(e.length===this.watched.length&&e.every((t,r)=>t===this.watched[r]))){this.unwatchElements(),this.watched=e,this.mockObserver=new MutationObserver(()=>this.requestUpdate());for(let t of e)t.addEventListener("spec-loaded",this.onSpecLoaded),this.mockObserver.observe(t,{attributes:!0,attributeFilter:["mock-server"]})}}unwatchElements(){for(let e of this.watched)e.removeEventListener("spec-loaded",this.onSpecLoaded);this.watched=[],this.mockObserver?.disconnect(),this.mockObserver=null}sourceUrl(e,t,r){return this.overridesUrl(e,t)?new URL(this.openapiUrl,document.baseURI).href:new URL(t.url,r).href}overridesUrl(e,t){return!!this.openapiUrl&&_e(e)[0]===t}async readSource(e,t,r){try{return{openapi:await this.readDocument(this.sourceUrl(e,t,r))}}catch(n){let o=this.overridesUrl(e,t)?this.openapiUrl:t.url;return{problem:{level:"warning",path:`sourceDescriptions.${t.name}`,message:`could not load ${o}: ${n.message}`}}}}suppliesSpec(e,t,r){return!r||r.tagName==="RAPI-DOC-MINI"?!1:!(this.openapiUrl&&_e(e)[0]?.name===t)}elementSpecUrl(e){return e?.specUrl?new URL(e.specUrl,document.baseURI).href:""}pairElements(e,t){let r=_e(e),n=this.forElements(),o=new Map,s=[];for(let a of n){let l=a.getAttribute("arazzo-source");l?r.some(p=>p.name===l)&&!o.has(l)&&o.set(l,a):s.push(a)}let i=[];for(let a of s){let l=this.elementSpecUrl(a),p=l&&r.find(c=>!o.has(c.name)&&this.sourceUrl(e,c,t)===l);p?o.set(p.name,a):i.push(a)}for(let a of i){let l=r.find(p=>!o.has(p.name));if(!l)break;o.set(l.name,a)}return o}pairUp(e,t,r){this.watchElements();let n=_e(e),o=this.pairElements(e,t);this.awaited=new Map;for(let[i,a]of o){let l=n.find(c=>c.name===i);if(!r||this.openapiUrl&&l===n[0])continue;let p=this.sourceUrl(e,l,t);this.awaited.set(a,p),a.tagName!=="RAPI-DOC-MINI"&&!this.showsSource(a,p)&&this.handOver(a,p)}let s=new Map;for(let[i,a]of this.pairedSpecs)o.get(i)===a.el&&s.set(i,a);this.paired=o,this.pairedSpecs=s}async repair(e){let t=this.doc;if(!t)return;let r=this.arazzoHref;this.pairUp(t,r,e),this.useElementSpecs(),this.applyFilters();let n=_e(t).filter(o=>!this.specObjects.has(o.name)&&!this.fetching.has(o.name)&&!this.unloadable.has(o.name)&&!this.suppliesSpec(t,o.name,this.paired.get(o.name)));await Promise.all(n.map(async o=>{this.fetching.add(o.name);let s=await this.readSource(t,o,r);this.fetching.delete(o.name),this.doc===t&&(s.problem?(this.unloadable.add(o.name),this.problems=[...this.problems,s.problem]):(this.specObjects=new Map(this.specObjects).set(o.name,s.openapi),this.sources=new Map(this.sources).set(o.name,Xt(s.openapi))))}))}useElementSpecs(e){if(!this.doc)return;let t=new Map(this.sources),r=new Map(this.pairedSpecs),n=!1;for(let[o,s]of this.paired){if(!this.suppliesSpec(this.doc,o,s)||e&&s!==e)continue;let i=s.resolvedSpec;if(!i||i.isSpecLoading||i.specLoadError||s.loading)continue;let a=this.awaited.get(s);if(a&&this.elementSpecUrl(s)!==a)continue;let l=r.get(o),p=l?.spec===i?l.index:Xr(i);t.get(o)!==p&&(r.set(o,{el:s,url:this.elementSpecUrl(s),spec:i,index:p}),t.set(o,p),n=!0)}n&&(this.pairedSpecs=r,this.sources=t)}applyFilters(){let e=this.graph;if(e)for(let[t,r]of this.paired){if(r.tagName!=="RAPI-DOC-MINI"||!this.specObjects.has(t))continue;let n=e.steps.map(i=>i.operation).filter(i=>i?.source===t).map(i=>`${i.method.toUpperCase()} ${i.path}`),o=[...new Set(n)].join(" ")||"!/**";r.getAttribute("filter-operations")!==o&&r.setAttribute("filter-operations",o);let s=this.awaited.get(r);s&&!this.showsSource(r,s)&&this.handOver(r,s)}}specInputs(){let e=_e(this.doc)[0],t=Object.fromEntries(this.specObjects);for(let[r,n]of this.pairedSpecs)t[r]=n.spec;for(let[r,n]of this.importedSpecs)t[r]??=n;return{first:e,spec:e?t[e.name]:null,sources:t}}get mockedSources(){let e=new Set;for(let[t,r]of this.paired)r.mockServer==="true"&&e.add(t);return e}get inBrowserMock(){return this.mockedSources.size>0}get runsMocked(){return this.inBrowserMock||this.serverIsMock==="true"}openDocument(e,t){this.pendingWorkflow=t,this.followingStep=!0,this.selectedStepId="",this.arazzoUrl=e}goBack(){let e=[...this.openedFrom],t=e.pop();t&&(this.openedFrom=e,this.openDocument(t.url,t.workflowId))}renderBackLink(){let e=this.openedFrom[this.openedFrom.length-1];return e?P`<button type="button" class="btn btn-outline flow-back" part="btn btn-outline back-button" @click="${()=>this.goBack()}">‹ Back to ${decodeURIComponent(new URL(e.url).pathname.split("/").pop()||e.url)} · ${e.workflowId}</button>`:L}readRoute(){let e=new URLSearchParams(window.location.search);return{workflow:e.get("workflow")||"",step:e.get("step")||""}}writeRoute(){let e=this.graph;if(this.updateRoute!=="true"||!e)return;let t=new URL(window.location.href);t.searchParams.set("workflow",e.workflowId),e.steps.some(r=>r.stepId===this.selectedStepId)?t.searchParams.set("step",this.selectedStepId):t.searchParams.delete("step"),t.href!==window.location.href&&window.history.replaceState(window.history.state,"",t.href)}async showLinkedStep(e){let t=this.graph?.steps.find(r=>r.stepId===e);t&&(this.selectStep(e),await this.showOperation(t)||(this.linkedFocus=e),await this.updateComplete,this.scrollToStep(e))}scrollToStep(e){let t=this.renderRoot.querySelector(`.rf-step[data-step-id="${CSS.escape(e)}"]`);t&&this.scrollToCenter(t.getBoundingClientRect())}selectStep(e){let t=this.graph,r=t?.steps.find(i=>i.stepId===e);if(!r)return;this.selectedStepId=e;let n=r.operation;if(this.emit("step-click",{workflowId:t.workflowId,stepId:e,operation:n,workflowRef:r.workflowId}),r.kind==="workflow"&&this.workflowIds.includes(r.workflowId)){this.workflowId=r.workflowId,this.selectedStepId="",this.writeRoute();return}let o=r.kind==="workflow"&&tn(r.workflowId),s=o&&this.arazzoSources[o.source];s?(this.openedFrom=[...this.openedFrom,{url:this.arazzoHref,workflowId:t.workflowId}],this.openDocument(s.location,o.workflowId)):(this.writeRoute(),this.linkedFocus="",this.trace.forEach((i,a)=>i.stepId===e&&this.entryOpen.delete(a)),this.showOperation(r).then(i=>{!i&&this.trace.some(a=>a.stepId===e)&&this.updateComplete.then(()=>{this.renderRoot.querySelector(`.run-trace li[data-step-id="${CSS.escape(e)}"]`)?.scrollIntoView({block:"nearest",behavior:"smooth"})})}))}async showOperation(e){let t=e?.operation,r=t&&this.paired.get(t.source);if(!r)return!1;if(typeof r.showOperation=="function")return r.showOperation(`${t.method.toUpperCase()} ${t.path}`);let n=(r.resolvedSpec?.tags||[]).flatMap(o=>o.paths||[]).find(o=>t.operationId&&o.operationId===t.operationId||o.method===t.method&&o.path===t.path);return n?.elementId?(r.scrollToPath(n.elementId),!0):!1}showLinkedOperation(e){let t=this.graph?.steps.find(n=>n.stepId===this.linkedFocus);if(!t||this.paired.get(t.operation?.source)!==e)return;let r=this.linkedFocus;window.setTimeout(async()=>{this.linkedFocus===r&&await this.showOperation(t)&&(this.linkedFocus="")},150)}onDiagramEvent(e){if(e instanceof KeyboardEvent&&e.key!=="Enter"&&e.key!==" ")return;let t=e.target,r=t?.closest?.(".rf-anim-btn");if(r){if(e.preventDefault(),r.classList.contains("rf-anim-start-btn"))this.replayAnimation();else if(r.classList.contains("rf-anim-pause-btn"))this.animator.state==="playing"?this.pauseAnimation():this.playAnimation();else{let o=dn[(dn.indexOf(this.animSpeed)+1)%dn.length];this.animateSpeed=String(o)}return}let n=t?.closest?.(".rf-jump, .rf-clickable");if(n)if(e.preventDefault(),n.classList.contains("rf-jump")){let o=n.getAttribute("data-from-step")||"";this.selectStep(o),this.updateComplete.then(()=>this.scrollToStep(o))}else this.selectStep(n.getAttribute("data-step-id")||"")}onDiagramHover(e){let t=e.type==="mouseleave"?null:e.target?.closest?.("[data-step-id], [data-from-step]"),r=t?.getAttribute("data-step-id")||t?.getAttribute("data-from-step")||"";if(r===this.linkedStepId)return;this.linkedStepId=r;let n=this.renderRoot.querySelector(".flow-diagram svg");if(!n||(n.querySelectorAll(".rf-linked").forEach(s=>s.classList.remove("rf-linked")),!r))return;let o=CSS.escape(r);n.querySelectorAll(`[data-step-id="${o}"], [data-from-step="${o}"]`).forEach(s=>s.classList.add("rf-linked"))}scrollToCenter(e){let t=s=>s.parentElement||s.getRootNode().host||null,r=t(this);for(;r;){let{overflowY:s}=getComputedStyle(r);if(/(auto|scroll)/.test(s)&&r.scrollHeight>r.clientHeight)break;r=t(r)}let n=r?r.getBoundingClientRect():{top:0,height:window.innerHeight},o=e.top-n.top-(n.height-Math.min(e.height,n.height))/2;(r||window).scrollBy({top:o,behavior:"smooth"})}setView(e){e!==this.view&&(this.view=e,this.emit("view-change",{view:e}))}clearLog(){this.reportRun=null,this.runningStepId="",this.trace=[],this.entryOpen.clear(),this.runResult=null,this.runSentInputs=null,this.runProblem=""}resetRun(){this.runAbort?.abort(),this.runAbort=null,this.runState="idle",this.clearLog();let e={};for(let t of this.graph?.inputDetails||[])t.default!==void 0&&(e[t.name]=typeof t.default=="string"?t.default:JSON.stringify(t.default));this.runInputs=e}credentialsFromElement(e){let t={};for(let r of e?.resolvedSpec?.securitySchemes||[]){let n=r?.finalKeyValue;n&&r.securitySchemeId&&(r.type==="apiKey"?t[r.securitySchemeId]=n:/^basic /i.test(n)?t[r.securitySchemeId]=atob(n.slice(6)):t[r.securitySchemeId]=n.replace(/^(bearer|mac)\s+/i,""))}return t}prepareRun(e){let{first:t,spec:r,sources:n}=this.specInputs();if(!r)return{problem:"the OpenAPI document of the first source is not loaded"};let o=[],s=cn(r,{arazzo:this.doc,sources:n,arazzoSources:this.arazzoSources,onProblem:p=>o.push(p)}),i=s.tools.find(p=>p.workflow===e.workflowId);if(!i){let p=o.find(c=>c.workflowId===e.workflowId);return{problem:p?p.reasons.join("; "):"this workflow cannot be run"}}let a={},l=this.typedCredentials();for(let[p,c]of this.paired)c.selectedServer?.computedUrl&&(a[p]=c.selectedServer.computedUrl),l={...l,...this.credentialsFromElement(c)};return this.serverUrl&&(a[t.name]=this.serverUrl),{runtime:ja(s,{credentials:l,baseUrls:a,externalHosts:["*"]}),tool:i}}coerceInputs(e){let t={};for(let r of e.inputDetails){let n=this.runInputs[r.name];n!==void 0&&n!==""&&(t[r.name]=fu(r.type,n))}return t}async executeRun(e){this.animator.stop(),this.animStoppedByRun=!0;let t=this.prepareRun(e);if(this.clearLog(),this.revealRunOutput=!0,!t.runtime){this.runProblem=t.problem,this.runState="done";return}let r=this.coerceInputs(e);this.runSentInputs=r,this.runState="running";let n=this.mockedSources,o=new Map(e.steps.map(d=>[d.stepId,d.operation?.source])),s=new Set(e.steps.filter(d=>d.kind==="external").map(d=>d.stepId)),i=this.statusCodesByStep(e),a=[];if(Object.keys(i).length){for(let d of n){let g=this.paired.get(d),h={};for(let y of e.steps){let m=y.operation;m?.source===d&&i[y.stepId]&&(h[`${m.method.toUpperCase()} ${m.path}`]=i[y.stepId])}i["*"]&&(h["*"]=i["*"]),a.push({el:g,code:g.mockServerStatusCode}),g.mockServerStatusCode=h}await Promise.all(a.map(d=>d.el.updateComplete))}let l=new AbortController;this.runAbort=l;let p=this.hooks,c=new Map,u=await t.runtime.callTool(t.tool.name,r,{signal:l.signal,maxStepRuns:wu,onStepStart:d=>{this.runAbort===l&&!d.calledFrom&&(this.runningStepId=d.stepId),d.calledFrom||c.set(`${d.stepId}#${d.attempt}`,performance.now())},onStep:d=>{if(this.runAbort!==l||d.calledFrom)return;this.runningStepId="";let g=s.has(d.stepId),h=n.has(o.get(d.stepId)),y=!g&&(h||this.serverIsMock==="true"),m=c.get(`${d.stepId}#${d.attempt}`),f=m===void 0?void 0:Math.round(performance.now()-m);this.trace=[...this.trace,{...d,mocked:y,external:g,durationMs:f}]},beforeRequest:async d=>{if(await p?.beforeRequest?.(d)===!1)return!1;let g=new CustomEvent("before-step",{detail:d,bubbles:!0,composed:!0,cancelable:!0});return this.dispatchEvent(g)?void 0:!1},afterResponse:async d=>{await p?.afterResponse?.(d),this.emit("after-step",d)},...p?.authenticate&&{authenticate:p.authenticate},requestHeaders:d=>{if(n.has(o.get(d.stepId))||s.has(d.stepId))return;let g=((h,y)=>qn(h,y-1))(i[d.stepId]||i["*"]||"",d.attempt);return g?{Prefer:`code=${g}`}:void 0}});for(let d of a)d.el.mockServerStatusCode=d.code;this.runAbort===l&&(this.runAbort=null,this.runningStepId="",this.runResult=u,this.runState="done",this.emit("after-workflow",{workflowId:e.workflowId,inputs:r,result:u,trace:this.trace}))}playAnimation(){this.clearSelectedStep(),this.animator.play()}clearSelectedStep(){this.selectedStepId&&(this.selectedStepId="",this.writeRoute())}pauseAnimation(){this.animator.pause()}replayAnimation(){this.clearSelectedStep(),this.animator.restart()}updateAnimation(e){let t=this.animator,r=this.animateLoopValue.toLowerCase();if(t.loop=r==="infinite"?1/0:Math.max(1,parseInt(r,10)||1),t.speed=this.animSpeed,t.controls=this.animateControls!=="false",t.info=this.animSingle?"under":"side",e.has("selectedStepId")&&this.selectedStepId&&t.pause(),["animate","doc","workflowId","sources","report"].some(n=>e.has(n))){let n=this.animateValue?this.graph:null,o=n&&{responses:a=>this.documentedResponses(a),graphOf:a=>this.workflowIds.includes(a)?Fs(this.doc,a,{sources:this.sources}):null,run:this.recordedRunOf(n.workflowId)},s=n?Cr(n,this.animateValue,o):null;this.animEmpty=!!s&&!s.variants.length,this.animSingle=s?.variants.length===1&&s.mode!=="report"&&(s.mode==="tour"||Cr(n,"tour",o).variants.length===1);let i=s?JSON.stringify(s.variants):"";if(i!==this.animKey){for(let l of s?.warnings||[]);let a=t.state==="playing";this.animKey=i,this.animStoppedByRun=!1,t.setPath(s),(s&&(a||this.animateStart==="load")||s&&this.animateStart==="visible"&&!t.held.has("offscreen"))&&t.play()}}t.sync()}documentedResponses(e){let t=e.operation;if(!t)return[];let r=(this.specObjects.get(t.source)||this.importedSpecs.get(t.source))?.paths?.[t.path]?.[t.method]?.responses;if(r)return Object.keys(r);for(let n of this.pairedSpecs.get(t.source)?.spec?.tags||[]){let o=(n.paths||[]).find(s=>s.path===t.path&&String(s.method).toLowerCase()===t.method);if(o)return Object.keys(o.responses||{})}return[]}get animateValue(){return(this.animate??"").trim()}get animateLoopValue(){return(this.animateLoop??"").trim()||"1"}get animSpeed(){let e=Number(this.animateSpeed);return e>0?e:1}renderAnimation(){return!this.animateValue||!this.animEmpty?L:P`<div class="flow-anim-empty" part="animation-empty">No recorded run to play</div>`}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}standaloneSchemes(){let e=new Map;for(let[t,r]of this.specObjects){if(this.paired.has(t))continue;let n=r?.components?.securitySchemes||r?.securityDefinitions||{};for(let[o,s]of Object.entries(n))s&&typeof s=="object"&&s.type&&!e.has(o)&&e.set(o,{id:o,type:s.type,scheme:s.scheme,in:s.in,name:s.name})}return[...e.values()]}typedCredentials(){let e={},t=this.standaloneSchemes();for(let[r,n]of Object.entries(this.manualCredentials)){if(!n)continue;let o=t.find(s=>s.id===r);e[r]=o?.type==="http"&&String(o.scheme).toLowerCase()==="basic"?n:n.replace(/^bearer\s+/i,"")}return e}field(e,t,r,{required:n=!1,mono:o=!0}={}){return P`<label class="run-field"><span class="run-field-label"><span class="run-field-name" style="${o?"":"font-family: var(--font-sans)"}">${n?P`<span class="run-field-required" title="Required">*</span>`:L}${e} </span>${t?P`<span class="run-field-type">${t}</span>`:L} </span>${r}</label>`}renderCredentials(){let e=this.standaloneSchemes();return e.length?P`<h3 part="heading heading-3">Credentials <span class="muted">kept in this page only</span></h3>${e.map(t=>this.field(t.id,t.type,P`<input type="password" part="textbox" name="${`credential-${t.id}`}" autocomplete="off" .value="${this.manualCredentials[t.id]??""}" placeholder="${t.type==="apiKey"?`API key (${t.in||"header"} ${t.name})`:t.type==="http"&&String(t.scheme).toLowerCase()==="basic"?"user:password":"token"}" @input="${r=>this.manualCredentials={...this.manualCredentials,[t.id]:r.target.value}}">`))}`:L}statusCodeFor(e,t){return this.statusCodes&&t in this.statusCodes?String(this.statusCodes[t]??""):e.steps.find(r=>r.stepId===t)?.mockStatusCode||""}statusCodesByStep(e){let t={};for(let r of["*",...e.steps.map(n=>n.stepId)]){let n=this.statusCodeFor(e,r).trim();n&&(t[r]=n)}return t}renderStatusCodes(e){if(!this.runsMocked)return L;let t=this.inBrowserMock,r=(o,s)=>this.statusCodes={...this.statusCodes,[o]:s},n=e.steps.filter(o=>o.operation);return P`<details class="run-mock" ?open="${Object.keys(this.statusCodesByStep(e)).length>0}"><summary>Mock Response Status <span class="muted">${t?"the in-browser mock answers with":"the mock server answers with (sent as Prefer: code=)"}</span></summary><p class="muted run-mock-help">Make the mock answer with an HTTP status, to try the workflow's failure paths: its retries, gotos and ends. Enter one code (<code>404</code>), or several separated by commas (<code>503, 503, 200</code>) to give a step's attempts one each, in turn; <code>random:200, 500</code> picks one at random for each attempt. Leave a field empty for the success response; a step's own field overrides Every step. A step's <code>x-mock-server-status-code</code> in the workflow fills its field.</p><div class="run-mock-rows">${this.field("Every step","empty: success response",P`<input type="text" part="textbox" name="mock-status" .value="${this.statusCodeFor(e,"*")}" placeholder="e.g. 404, 503, 200 or random:200, 500" @input="${o=>r("*",o.target.value)}">`,{mono:!1})} ${n.map(o=>this.field(o.stepId,`${o.operation.method.toUpperCase()} ${o.operation.path}`,P`<input type="text" part="textbox" name="${`mock-status-${o.stepId}`}" .value="${this.statusCodeFor(e,o.stepId)}" placeholder="Same as every step" @input="${s=>r(o.stepId,s.target.value)}">`))}</div></details>`}renderInputsForm(e){let t=(s,i)=>this.runInputs={...this.runInputs,[s]:i},r=this.runState==="running",n=this.runsMocked,o=this.inBrowserMock?"The in-browser mock of the paired elements answers this run's requests to their APIs; they do not reach the server":"Runs go to a mock server (server-is-mock)";return P`<form class="run-inputs" part="run-inputs" @submit="${s=>{s.preventDefault(),r||this.executeRun(e)}}">${this.renderCredentials()} ${e.inputDetails.length?P`<h3 part="heading heading-3">Inputs</h3>`:P`<p class="muted">This workflow takes no inputs.</p>`} ${e.inputDetails.map(s=>this.field(s.name,s.type,s.enum?P`<select name="${s.name}" @change="${i=>t(s.name,i.target.value)}"><option value="" ?selected="${!this.runInputs[s.name]}"></option>${s.enum.map(i=>P`<option value="${String(i)}" ?selected="${String(i)===this.runInputs[s.name]}">${String(i)}</option>`)}</select>`:P`<input type="${s.format==="password"?"password":"text"}" part="textbox" autocomplete="${s.format==="password"?"off":L}" name="${s.name}" .value="${this.runInputs[s.name]??""}" placeholder="${s.description||""}" ?required="${s.required}" @input="${i=>t(s.name,i.target.value)}">`,{required:s.required}))} ${this.renderStatusCodes(e)} ${this.renderRunTargets(e)}<div class="run-actions">${r?P`<button type="button" class="btn btn-outline run-stop" part="btn btn-outline run-stop" @click="${()=>this.runAbort?.abort()}">STOP</button>`:L} ${this.runState==="done"?P`<button type="button" class="btn btn-outline run-clear" part="btn btn-outline run-clear" @click="${()=>this.resetRun()}">CLEAR LOGS</button>`:L} <button type="submit" class="btn btn-primary run-button" part="btn btn-primary run-button" ?disabled="${r}" title="${n?o:L}">${r?"RUNNING...":`RUN WORKFLOW${n?" (Mock)":""}`}</button></div></form>`}scrollToRunOutput(){let e=this.shadowRoot?.querySelector(".run-log-head, .run-problem");if(!e)return;this.revealRunOutput=!1;let{top:t,bottom:r}=e.getBoundingClientRect();if(t>=0&&r<=window.innerHeight)return;let n=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;e.scrollIntoView({block:"start",behavior:n?"auto":"smooth"})}isEntryOpen(e,t){return this.entryOpen.get(t)??(e.outcome==="failure"||!!this.selectedStepId&&e.stepId===this.selectedStepId)}entryToggled(e,t){let r=this.trace[e];r&&t!==this.isEntryOpen(r,e)&&(this.entryOpen.set(e,t),this.requestUpdate())}openAllEntries(e){this.trace.forEach((t,r)=>this.entryOpen.set(r,e)),this.requestUpdate()}renderTraceEntry(e,t,r=!0){let n=Je[e.outcome==="success"?"passed":"failed"],o=a=>{let l=typeof a=="string"?a:JSON.stringify(a,null,2);return l&&l.length>4e3?`${l.slice(0,4e3)}\u2026`:l},s=e.request?`${e.request.method||""} ${e.request.url||""}`.trim():e.workflow?`\u2192 workflow ${e.workflow}`:"",i=e.failedCriterion||e.action||e.attempt>1||e.mocked&&r;return P`<li class="trace-${e.outcome}" data-step-id="${e.stepId}"><details ?open="${this.isEntryOpen(e,t)}" @toggle="${a=>this.entryToggled(t,a.target.open)}"><summary><span class="trace-seq">${t+1}.</span> <span class="trace-step" title="${e.stepId}">${e.stepId}</span> <span class="trace-request" title="${s}">${s}</span> <span class="trace-status">${e.response?`HTTP ${e.response.status}`:e.workflow?"":"no response"}</span> <span class="trace-time">${(a=>typeof a=="number"?a<1e3?`${a} ms`:`${(a/1e3).toFixed(1)} s`:"")(e.durationMs)}</span> <span class="trace-outcome" aria-label="${n.label}">${n.mark}</span> <span class="trace-expander" aria-hidden="true"></span></summary>${i?P`<p class="trace-detail">${e.failedCriterion?P`<span class="trace-check-failed">Check Failed:</span><code>${Sr(e.failedCriterion,e.got)}</code>`:L} ${e.action?P`<span class="muted">→ ${e.action.type}${e.action.stepId?` ${e.action.stepId}`:""}</span>`:L} ${e.attempt>1?P`<span class="muted">attempt ${e.attempt}</span>`:L} ${e.mocked&&r?P`<span class="muted">mocked response</span>`:L}</p>`:L} ${e.external&&!e.response&&e.request?P`<p class="muted run-log-note">This step calls a URL outside the workflow's APIs (<code>x-operation</code>): that server must allow cross-origin requests from this page.</p>`:L} ${e.request?.body===void 0?L:P`<h4 part="heading heading-4">Request body</h4><pre>${o(e.request.body)}</pre>`} ${e.response?P`<h4 part="heading heading-4">Response</h4><pre>${o(e.response.body)}</pre>`:L} ${e.outputs&&Object.keys(e.outputs).length?P`<h4 part="heading heading-4">Outputs</h4><pre>${o(e.outputs)}</pre>`:L}</details></li>`}runTargets(e){let t=[...new Set(e.steps.map(a=>a.operation?.source).filter(Boolean))],{first:r,sources:n}=this.specInputs(),o=t.length?t:r?[r.name]:[],s=this.mockedSources,i=new Map(this.paired);return o.map(a=>s.has(a)?{name:a,url:"",mock:"the in-browser mock"}:{name:a,url:i.get(a)?.selectedServer?.computedUrl||a===r?.name&&this.serverUrl||n[a]&&vi(n[a],!1,"")||"",mock:this.serverIsMock==="true"?"a mock server":""})}renderRunTargets(e){let t=this.runTargets(e);return t.length?P`<p class="run-target" part="run-target"><span class="muted">Sends requests to</span> ${t.map(r=>P`<span class="run-target-source">${t.length>1?P`<code>${r.name}</code>`:L} ${r.url?P`<span class="run-target-url">${r.url}</span>`:P`<span>${r.mock||"no server: the spec names none"}</span>`} ${r.url&&r.mock?P`<span class="muted">(${r.mock})</span>`:L}</span>`)}</p>`:L}recordedRunOf(e){if(!this.report)return null;let t=this.recordedRuns;if((t?.report!==this.report||t.arazzoUrl!==this.arazzoUrl)&&(t=this.recordedRuns={report:this.report,arazzoUrl:this.arazzoUrl,byId:new Map}),!t.byId.has(e)){let r="";try{r=this.arazzoHref}catch{}t.byId.set(e,du(this.report,e,r))}return t.byId.get(e)}workflowMark(e){return this.report?this.recordedRunOf(e)?.status||"notrun":""}get reportStarted(){if(!this.report?.start)return null;let e=new Date(this.report.start);return Number.isNaN(e.getTime())?null:{iso:e.toISOString(),full:e.toLocaleString(),short:e.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"})}}renderReportTally(e,t=!1){if(!this.report)return L;let r={};for(let a of e){let l=this.workflowMark(a);r[l]=(r[l]||0)+1}let n=Object.entries(Je).filter(([a])=>r[a]).map(([a,{mark:l,label:p}])=>({key:a,mark:l,text:`${r[a]} ${p.toLowerCase()}`})),o=this.reportStarted,s=o?P`<time class="flow-tally-time" datetime="${o.iso}" title="${o.full}">${o.short}</time>`:L,i=(a=L)=>P`<span class="flow-tally-file">${bu}<span class="flow-tally-name">${this.reportName}</span>${a}</span>`;return t?P`<div class="flow-tally stacked" part="report-tally"><span class="flow-tally-label">Workflow run report</span> ${i(s)}<ul class="flow-tally-results">${n.map(a=>P`<li class="flow-tally-part ${a.key}"><span class="flow-tally-mark" aria-hidden="true">${a.mark}</span>${a.text}</li>`)}</ul></div>`:P`<span class="flow-tally" part="report-tally">${i()}${s}${n.map(a=>P`<span class="flow-tally-part ${a.key}">${a.text}</span>`)}</span>`}pickWorkflow(e){e!==this.graph?.workflowId&&(this.workflowId=e,this.selectedStepId="",this.linkedFocus="",this.resetRun(),this.writeRoute(),this.emit("workflow-change",{workflowId:e}))}withWorkflowList(e,t,r){return this.workflowPicker!=="sidebar"||t.length<2?r:P`<div class="flow-layout"><div class="flow-layout-grid">${this.renderWorkflowList(e,t)}<div>${r}</div></div></div>`}renderWorkflowList(e,t){return P`<nav class="flow-list" part="workflow-list" aria-labelledby="flow-list-heading"><div class="flow-list-head"><h3 class="flow-list-heading" id="flow-list-heading" part="heading heading-3">Workflows <span class="flow-list-count">${t.length}</span></h3>${this.renderReportTally(t,!0)}</div><ol>${t.map((r,n)=>{let o=this.workflowMark(r),s=this.doc?.workflows?.find(i=>i?.workflowId===r)?.summary;return P`<li><button type="button" class="flow-list-item" aria-current="${r===e.workflowId?"true":"false"}" @click="${()=>this.pickWorkflow(r)}">${o?P`<span class="flow-list-result ${o}" aria-label="${Je[o]?.label||o}">${Je[o]?.mark||""}</span>`:L} <span class="flow-list-number">${n+1}.</span> <span class="flow-list-name">${s||r}</span> ${s?P`<span class="flow-list-id">${r}</span>`:L}</button></li>`})}</ol></nav>`}runLive(){this.reportAside=!0,this.resetRun()}showRecorded(){this.resetRun(),this.reportAside=!1,this.applyReport()}renderNotRunNote(e){if(this.workflowMark(e.workflowId)!=="notrun"||this.reportAside)return L;let t=this.reportStarted?.full;return P`<p class="flow-not-run" part="not-run"><span class="run-report-status notrun">${Je.notrun.label}</span> <span>${this.reportName}${t?`, ${t}`:""}, has no run of this workflow.</span></p>`}renderReportNote(){let e=this.reportRun;if(!this.report||!e)return L;let t=this.reportStarted?.full;return P`<p class="run-report-note" part="run-report"><span class="run-report-status ${e.status}">${Je[e.status]?.label||e.status}</span> <span>Run from <strong>${this.reportName}</strong>${t?`, ${t}`:""}</span> ${this.report.tool?P`<span class="muted">${this.report.tool}</span>`:L}</p>`}maskSecrets(e,t){let r=new Set((e.inputDetails||[]).filter(n=>n.format==="password").map(n=>n.name));return r.size?Object.fromEntries(Object.entries(t).map(([n,o])=>[n,r.has(n)?"\u2022\u2022\u2022\u2022\u2022\u2022":o])):t}renderRun(e){let t=this.allowTry!=="false",r=!!this.reportRun;if(!t&&!r&&!this.reportError)return L;let n=this.trace.length>0&&this.trace.every(i=>i.mocked),o=this.trace.length>0&&this.trace.every((i,a)=>this.isEntryOpen(i,a)),s=r?"Recorded run":this.report?"Live run":"Run";return P`<section class="flow-run ${r?"recorded":""}" part="run-panel"><div class="run-head"><h3 part="heading heading-3">${s}</h3>${r&&t?P`<button type="button" class="btn btn-primary run-live" part="btn btn-primary run-live" title="Set the recorded run aside and run this workflow here" @click="${()=>this.runLive()}">RUN LIVE</button>`:!r&&this.recordedRunOf(e.workflowId)?P`<button type="button" class="btn btn-outline run-recorded" part="btn btn-outline run-recorded" @click="${()=>this.showRecorded()}">SHOW RECORDED RUN</button>`:L}</div>${this.reportError?P`<p class="run-problem" role="alert">${this.reportError}</p>`:L} ${this.renderReportNote()} ${t&&!r?this.renderInputsForm(e):L} ${this.runSentInputs?P`<h4 part="heading heading-4">Inputs</h4><pre>${JSON.stringify(this.maskSecrets(e,this.runSentInputs),null,2)}</pre>`:L} ${this.trace.length?P`<div class="run-log-head"><h4 part="heading heading-4">Execution Log${n?P` <span class="run-log-note">(mocked responses)</span>`:L}</h4><button type="button" class="btn btn-outline log-toggle" part="btn btn-outline run-log-toggle" @click="${()=>this.openAllEntries(!o)}">${o?"Collapse all":"Expand all"}</button></div><ol class="run-trace">${this.trace.map((i,a)=>this.renderTraceEntry(i,a,!n))}</ol>`:L} ${this.runProblem?P`<p class="run-problem">Cannot run this workflow: ${this.runProblem}</p>`:L} ${this.runResult?this.runResult.isError?this.errorShownInLog()?L:P`<pre class="run-error">${this.runResult.content[0].text}</pre>`:P`<h4 part="heading heading-4">Outputs</h4><pre>${this.runResult.content[0].text}</pre>`:L}</section>`}errorShownInLog(){let e=String(this.runResult?.content?.[0]?.text||"").split(`
`)[0].replace(/ \(after \d+ retr(?:y|ies)\)$/,"");return this.trace.some(t=>t.outcome==="failure"&&t.failedCriterion&&e.endsWith(`at step ${t.stepId}: ${Sr(t.failedCriterion,t.got)}`))}viewName(){return["compact","minimal"].includes(this.view)?this.view:"expanded"}renderViewPicker(){if(this.showViewPicker!=="true")return L;let e=this.viewName(),t=n=>{let o=n.length;return P`<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.5"/>${n.map((s,i)=>Fi`<path d="M4.75 ${(a=>8+(a-(o-1)/2)*3)(i)}h${s}">`)}</svg>`},r=(n,o,s)=>P`<button type="button" class="btn btn-outline" part="btn btn-outline" title="${o}" aria-label="${o}" aria-pressed="${e===n?"true":"false"}" @click="${()=>this.setView(n)}">${t(s)}</button>`;return P`<div class="view-picker" part="view-picker" role="group" aria-label="Diagram view">${r("minimal","Minimal view",[6.5])}${r("compact","Compact view",[6.5,4])}${r("expanded","Expanded view",[6.5,4,6.5])}</div>`}mcpExportInput(){let{spec:e,sources:t}=this.specInputs();return!this.doc||!e?null:{spec:e,options:{arazzo:this.doc,sources:t,arazzoSources:this.arazzoSources,includeOperations:!1,serverName:this.mcpServerName||this.doc.info?.title||"workflows",workflowRuntime:yo}}}get mcpWorkflowCount(){let e=this.mcpExportInput();if(!e)return 0;let t=this.mcpCount;if(t?.doc===this.doc&&t.loaded===this.specObjects&&t.paired===this.pairedSpecs)return t.count;let r=0;try{r=cn(e.spec,e.options).tools.length}catch{r=0}return this.mcpCount={doc:this.doc,loaded:this.specObjects,paired:this.pairedSpecs,count:r},r}generateMcpServer(){let e=this.mcpExportInput();return e?uu(e.spec,e.options):null}downloadMcpServer(){let e=this.generateMcpServer();if(!e)return;let t=new Blob([(function(n){let o=new TextEncoder,s=Object.entries(n).map(([y,m])=>({name:o.encode(y),data:o.encode(String(m??""))}));for(let y of s)y.crc=cu(y.data);let i=s.reduce((y,m)=>y+30+m.name.length+m.data.length,0),a=s.reduce((y,m)=>y+46+m.name.length,0),l=new Uint8Array(i+a+22),p=new DataView(l.buffer),c=0,u=y=>{p.setUint16(c,y,!0),c+=2},d=y=>{p.setUint32(c,y>>>0,!0),c+=4},g=y=>{l.set(y,c),c+=y.length};for(let y of s)y.offset=c,d(67324752),u(20),u(2048),u(0),u(0),u(33),d(y.crc),d(y.data.length),d(y.data.length),u(y.name.length),u(0),g(y.name),g(y.data);let h=c;for(let y of s)d(33639248),u(20),u(20),u(2048),u(0),u(0),u(33),d(y.crc),d(y.data.length),d(y.data.length),u(y.name.length),u(0),u(0),u(0),u(0),d(0),d(y.offset),g(y.name);return d(101010256),u(0),u(0),u(s.length),u(s.length),d(a),d(h),u(0),l})(e.files)],{type:"application/zip"}),r=document.createElement("a");r.href=URL.createObjectURL(t),r.download=`${e.manifest.server.name.replace(/_/g,"-").replace(/-mcp$/,"")}-mcp.zip`,document.body.appendChild(r),r.click(),document.body.removeChild(r),URL.revokeObjectURL(r.href)}renderSourcePanel(){let e=this.showSourcePanel==="true",t=this.renderUrlForm(),r=e?(this.doc?.sourceDescriptions||[]).filter(a=>a?.name):[];if(!e)return t===L?L:P`<section class="flow-doc" part="source-panel"><div class="flow-doc-url">${t}</div></section>`;if(t===L&&!this.arazzoUrl&&!r.length)return L;let n=a=>!a.type||a.type==="openapi",o=a=>P`<dd part="${n(a)?"openapi-url":L}">${n(a)?L:P`<span class="flow-src-type">${a.type}</span>`}<span title="${a.name}">${this.sourceShownUrl(a)}</span></dd>`,s=_e(this.doc);if(s.length<=1){let a=r.filter(l=>l!==s[0]);return P`<section class="flow-doc flow-doc-pair" part="source-panel"><dl class="flow-pair"><dt>Arazzo</dt>${t===L?P`<dd part="arazzo-url">${this.arazzoUrl}</dd>`:P`<dd class="flow-pair-box">${t}</dd>`} ${s.length?P`<dt>OpenAPI</dt>${o(s[0])}`:L} ${a.map(l=>P`<dt>${l.name}</dt>${o(l)}`)}</dl></section>`}let i=t===L?this.arazzoUrl?P`<p class="flow-source"><span class="flow-source-label">Arazzo</span><span class="flow-source-url" part="arazzo-url">${this.arazzoUrl}</span></p>`:L:t;return P`<section class="flow-doc" part="source-panel">${i===L?L:P`<div class="flow-doc-url">${i}</div>`}<div class="flow-sources" part="source-list"><h3 class="flow-doc-title" part="heading heading-3">API sources</h3><dl>${r.map(a=>P`<dt>${a.name}</dt>${o(a)}`)}</dl></div></section>`}sourceShownUrl(e){let t=r=>{let n=new URL(r);return n.origin===location.origin?`${n.pathname}${n.search}${n.hash}`:r};try{let r=this.paired.get(e.name);if(this.suppliesSpec(this.doc,e.name,r)){let o=this.elementSpecUrl(r);return o?t(o):`from <${r.localName}${r.id?` id="${r.id}"`:""}>`}let n=this.arazzoHref||document.baseURI;return typeof e.url!="string"&&!this.overridesUrl(this.doc,e)?"":e.type&&e.type!=="openapi"?t(new URL(e.url,n).href):t(this.sourceUrl(this.doc,e,n))}catch{return String(e.url??"")}}renderUrlForm(){return this.allowArazzoUrlLoad==="true"?P`<form class="flow-url" part="arazzo-url-form" @submit="${e=>{e.preventDefault();let t=e.target.querySelector("input")?.value.trim();t&&(this.beforeBoxLoad={arazzoUrl:this.arazzoUrl,workflowId:this.workflowId,openapiUrl:this.openapiUrl},this.boxError="",this.followArazzo=!0,this.workflowId="",this.openapiUrl="",t===this.arazzoUrl?this.load():this.arazzoUrl=t)}}"><input type="text" name="arazzo-url" part="textbox arazzo-url-input" autocomplete="off" aria-label="Arazzo spec URL" placeholder="Arazzo spec URL (YAML or JSON)" spellcheck="false" .value="${this.boxValue??this.arazzoUrl}" @input="${()=>this.boxError=""}"> <button type="submit" class="btn btn-outline" part="btn btn-outline arazzo-url-load" ?disabled="${this.loading}">Load</button></form>${this.boxError?P`<p class="flow-url-error" part="arazzo-url-error" role="alert">${this.boxError}</p>`:L}`:L}render(){let e=this.animateValue?P`<button type="button" class="flow-anim-pointer" part="animation-pointer" hidden></button>`:L;return P`<slot name="header"></slot>${this.renderSourcePanel()}${this.renderBody()}${e}<slot name="footer"></slot>`}renderBody(){if(this.loadError)return P`<p class="flow-message" part="message">Could not load the workflows: ${this.loadError}</p>`;if(!this.doc)return this.loading?P`<p class="flow-message" part="message">Loading workflows…</p>`:L;let e=this.graph,t=this.workflowIds,r=this.viewName(),n={},o=(d,g)=>d&&(n[d]=[...n[d]||[],g]),s=e?this.runMarks(e):{classes:{},badges:{}};for(let[d,g]of Object.entries(s.classes))for(let h of g)o(d,h);o(this.selectedStepId,"rf-selected"),o(this.runningStepId,"rf-running");let i=Hc(e,{view:r,idPrefix:this.idPrefix,interactive:!0,stepClasses:n,stepBadges:s.badges,minScale:.85,showSources:!1,startBox:!!this.animateValue&&!this.animEmpty,startControls:!!this.animateValue&&!this.animEmpty&&this.animateControls!=="false",gutter:this.animateValue&&!this.animEmpty&&!this.animSingle?130:0}),a=this.problems.filter(d=>d.level==="error"||d.path.startsWith("sourceDescriptions")),l=this.showInfo!=="false",p=t.length>1&&this.workflowPicker!=="none",c=this.mcp==="true"&&this.mcpWorkflowCount>0,u=l||p||c||this.openedFrom.length>0;return P`${e?this.withWorkflowList(e,t,P`${u?P`<div class="flow-header" part="workflow-header">${this.renderBackLink()}<div class="flow-toolbar">${p?P`<label class="flow-picker" part="workflow-picker"><span class="flow-picker-label">Workflow</span> <select part="workflow-select" .value="${e.workflowId}" @change="${d=>this.pickWorkflow(d.target.value)}">${t.map((d,g)=>{let h=Je[this.workflowMark(d)];return P`<option value="${d}" ?selected="${d===e.workflowId}" aria-label="${h?`${g+1}. ${d}, ${h.label}`:L}">${g+1}. ${h?`${h.mark} ${d}`:d}</option>`})}</select> ${this.renderReportTally(t)}</label>`:e.summary&&l?P`<span class="flow-id">${e.workflowId}</span>`:L} ${e.summary||!l?L:P`<h2 class="flow-title" part="heading heading-2 workflow-title">${e.workflowId}</h2>`}<div class="flow-controls">${c?P`<button type="button" class="btn btn-outline" part="btn btn-outline mcp-export" title="Download an MCP server with one tool per workflow of this document" @click="${()=>this.downloadMcpServer()}">Export MCP Server</button>`:L}</div></div>${l&&e.summary?P`<h2 class="flow-title" part="heading heading-2 workflow-title">${e.summary}</h2>`:L} ${l&&e.description?P`<p class="flow-description" part="workflow-description">${e.description}</p>`:L}</div>`:L} ${this.renderNotRunNote(e)} ${this.renderAnimation()}<div class="flow-stage ${this.showViewPicker==="true"?"has-view-picker":""}" style="--flow-width:${i.width}px">${this.renderViewPicker()}<div class="flow-diagram" part="diagram" @click="${this.onDiagramEvent}" @keydown="${this.onDiagramEvent}" @mouseover="${this.onDiagramHover}" @mouseleave="${this.onDiagramHover}">${Xi(i.svg)}</div></div>${this.renderRun(e)}`):P`<p class="flow-message" part="message">No workflow to show.</p>`} ${a.length?P`<ul class="flow-problems" part="problems">${a.map(d=>P`<li class="${d.level}">${d.path?P`<code>${d.path}</code> `:L}${d.message}</li>`)}</ul>`:L}`}};H([re({type:String,attribute:"arazzo-url"})],D.prototype,"arazzoUrl",void 0),H([re({type:String,attribute:"allow-arazzo-url-load"})],D.prototype,"allowArazzoUrlLoad",void 0),H([re({type:String,attribute:"openapi-url"})],D.prototype,"openapiUrl",void 0),H([re({type:String,attribute:"for"})],D.prototype,"for",void 0),H([re({type:String,attribute:"workflow-id"})],D.prototype,"workflowId",void 0),H([re({type:String,attribute:"workflow-picker"})],D.prototype,"workflowPicker",void 0),H([re({type:String,attribute:"show-info"})],D.prototype,"showInfo",void 0),H([re({type:String,attribute:"update-route"})],D.prototype,"updateRoute",void 0),H([re({type:String,reflect:!0})],D.prototype,"view",void 0),H([re({type:String,attribute:"show-view-picker"})],D.prototype,"showViewPicker",void 0),H([re({type:String,attribute:"show-source-panel"})],D.prototype,"showSourcePanel",void 0),H([re({type:String,reflect:!0})],D.prototype,"theme",void 0),H([re({type:String,attribute:"color-scheme",reflect:!0})],D.prototype,"colorScheme",void 0),H([re({type:String,attribute:"allow-try"})],D.prototype,"allowTry",void 0),H([re({type:String,attribute:"server-url"})],D.prototype,"serverUrl",void 0),H([re({type:String,attribute:"server-is-mock"})],D.prototype,"serverIsMock",void 0),H([re({type:String,attribute:"report-url"})],D.prototype,"reportUrl",void 0),H([re({type:String,attribute:"allow-report-drop"})],D.prototype,"allowReportDrop",void 0),H([re({type:String,attribute:"mcp"})],D.prototype,"mcp",void 0),H([re({type:String,attribute:"mcp-server-name"})],D.prototype,"mcpServerName",void 0),H([re({type:String,attribute:"animate"})],D.prototype,"animate",void 0),H([re({type:String,attribute:"animate-start"})],D.prototype,"animateStart",void 0),H([re({type:String,attribute:"animate-loop"})],D.prototype,"animateLoop",void 0),H([re({type:String,attribute:"animate-speed"})],D.prototype,"animateSpeed",void 0),H([re({type:String,attribute:"animate-controls"})],D.prototype,"animateControls",void 0),H([se()],D.prototype,"doc",void 0),H([se()],D.prototype,"sources",void 0),H([se()],D.prototype,"problems",void 0),H([se()],D.prototype,"loading",void 0),H([se()],D.prototype,"loadError",void 0),H([se()],D.prototype,"selectedStepId",void 0),H([se()],D.prototype,"animEmpty",void 0),H([se()],D.prototype,"animSingle",void 0),H([se()],D.prototype,"openedFrom",void 0),H([se()],D.prototype,"runState",void 0),H([se()],D.prototype,"runInputs",void 0),H([re({type:Object,attribute:!1})],D.prototype,"statusCodes",void 0),H([re({type:Object,attribute:!1})],D.prototype,"hooks",void 0),H([se()],D.prototype,"manualCredentials",void 0),H([se()],D.prototype,"runningStepId",void 0),H([se()],D.prototype,"trace",void 0),H([se()],D.prototype,"runResult",void 0),H([se()],D.prototype,"runSentInputs",void 0),H([se()],D.prototype,"runProblem",void 0),H([se()],D.prototype,"report",void 0),H([se()],D.prototype,"reportAside",void 0),H([se()],D.prototype,"reportRun",void 0),H([se()],D.prototype,"reportError",void 0),H([se()],D.prototype,"boxError",void 0),H([se()],D.prototype,"boxValue",void 0),D=H([(e=>(t,r)=>{r===void 0?customElements.define(e,t):r.addInitializer(()=>{customElements.define(e,t)})})("rapi-flow")],D);var vu=D;export{vu as default};
