import test,{afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {trackShiprocketAwb} from '../lib/tracking/shiprocket';
const originalFetch=globalThis.fetch;
const email=process.env.SHIPROCKET_API_EMAIL,password=process.env.SHIPROCKET_API_PASSWORD;
afterEach(()=>{globalThis.fetch=originalFetch;if(email===undefined)delete process.env.SHIPROCKET_API_EMAIL;else process.env.SHIPROCKET_API_EMAIL=email;if(password===undefined)delete process.env.SHIPROCKET_API_PASSWORD;else process.env.SHIPROCKET_API_PASSWORD=password;});
test('Shiprocket auto-confirmation requires current Delivered and exact explicit AWB',async()=>{process.env.SHIPROCKET_API_EMAIL='fixture@example.com';process.env.SHIPROCKET_API_PASSWORD='fixture';const awb='54682010000022';for(const [current_status,awb_code,expected] of [['Delivered',awb,true],['RTO Delivered',awb,false],['Undelivered',awb,false],['In Transit',awb,false],['Delivered','999',false],['Delivered','',false]]){globalThis.fetch=async input=>new Response(JSON.stringify(String(input).includes('/auth/login')?{token:'fixture'}:{tracking_data:{shipment_track:[{current_status_id:7,shipment_status:7,current_status,awb_code}],shipment_track_activities:[{activity:'Delivered'}]}}));assert.equal((await trackShiprocketAwb(awb)).deliveryConfirmed,expected);}});
