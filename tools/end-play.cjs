// Only the browser returned by this test's own chromium.launch(). Await
// the contexts before deleting the Playwright profile, including on failure.
module.exports=async function endPlay(browser){
 try{
   await Promise.all(browser.contexts().map(context=>context.close()));
 }finally{
   await browser.close();
 }
};
