import test from 'node:test';import assert from 'node:assert/strict';
import {humanSupportReply,buildChatPrompt,parseChatReply} from '../lib/ai/live-chat-core';
const customer=(message:string)=>[{sender:'customer',message}];
test('payment failures, complaints and human requests hand off without pretending to act',()=>{for(const message of ['I paid but not confirmed','payment is stuck','charged twice','Where is my order?','I received the wrong perfume','I want a human'])assert.ok(humanSupportReply(customer(message)),message);assert.match(humanSupportReply(customer('I paid but not confirmed'))!.join(' '),/don’t pay again/);assert.equal(humanSupportReply(customer('What is the return policy?')),null);assert.equal(humanSupportReply(customer('Is COD available?')),null);});
test('chat uses current context and redacts contact data before provider submission',()=>{const prompt=buildChatPrompt([...customer('My email is private@example.com and number 9900000000'),{sender:'admin',message:'You wanted fresh office fragrances.'},...customer('yes under 900 please')],{catalogue:[{name:'Strong with you',price:799}],offers:[]});assert.ok(prompt.system.includes('LIVE_BUSINESS_CONTEXT'));assert.ok(prompt.system.includes('Strong with you'));assert.ok(prompt.conversation.includes('fresh office'));assert.ok(!prompt.conversation.includes('private@example.com'));assert.ok(!prompt.conversation.includes('9900000000'));assert.ok(!prompt.system.includes('HUME200'));assert.ok(prompt.system.includes('20%'));});
test('output preserves short bubbles but rejects off-site and private order links',()=>{assert.deepEqual(parseChatReply('A fresh option.|||https://humefragrance.com/shop'),['A fresh option.','https://humefragrance.com/shop']);for(const reply of ['', 'Visit https://evil.example/pay','See https://humefragrance.com.evil.example/shop','https://humefragrance.com/order/private-token','https://evil@humefragrance.com/shop'])assert.equal(parseChatReply(reply),null);});
test('model formatting becomes clickable public links without Markdown noise',()=>{assert.deepEqual(parseChatReply('Try **The Blue**: [/product/the-blue](/product/the-blue)'),['Try The Blue: https://humefragrance.com/product/the-blue']);assert.equal(parseChatReply('Use /checkout/private'),null);const prompt=buildChatPrompt(customer('My OTP is 123456'),{});assert.ok(!prompt.conversation.includes('123456'));});
test('minor model separator variations do not leak formatting into chat',()=>{assert.deepEqual(parseChatReply('15 testers for INR 999.\n||\nhttps://humefragrance.com/shop'),['15 testers for INR 999.','https://humefragrance.com/shop']);});

test("AI replies reject non-Latin scripts and always instruct English regardless of the customer language", () => {
  for (const response of [
    "Our offers are available.|||多様\nhttps://humefragrance.com",
    "こんにちは",
    "你好",
    "नमस्ते",
    "مرحبا",
    "Здравствуйте",
    "안녕하세요",
  ]) assert.equal(parseChatReply(response), null);
  for (const request of ["Please reply in Japanese", "你好，有优惠吗？", "Answer in Hindi"]) {
    const prompt = buildChatPrompt(customer(request), {});
    assert.match(prompt.system, /Always reply in English only/);
    assert.ok(!prompt.system.includes("Match the language"));
  }
  assert.deepEqual(parseChatReply("A warm vanilla scent for ₹799 — try HUME’s collection."), ["A warm vanilla scent for ₹799 — try HUME’s collection."]);
  assert.deepEqual(parseChatReply("Inspired by Hermès. https://humefragrance.com/shop"), ["Inspired by Hermès. https://humefragrance.com/shop"]);
});
