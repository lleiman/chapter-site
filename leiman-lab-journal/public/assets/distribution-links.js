export const distributionMedia = Object.freeze({
  vc:'referral',telegram:'messenger',instagram:'social',linkedin:'social',reddit:'social',
  substack:'email',newsletter:'email',medium:'referral',researchgate:'referral',external:'referral',
  "hacker-news":'referral',"product-hunt":'referral',"dev":'referral',"indie-hackers":'referral',"gumroad":'referral',"note":'referral',"zenn":'referral',"qiita":'referral',"tabnews":'referral',"imasters":'referral',"hotmart":'referral',"forobeta":'referral',"platzi":'referral',"analytics-vidhya":'referral',"geeksforgeeks":'referral',"yourstory":'referral',"kompasiana":'referral',"idn-times":'referral',"karyakarsa":'referral',
});
export const distributionOrigin = 'https://leimanlab.com';
export const placementKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function distributionLink(url,channel,campaign,post) {
  const target = new URL(url,distributionOrigin);
  if (target.origin!==distributionOrigin || target.username || target.password || target.hash ||
      [...target.searchParams].some(([key,value])=>target.pathname!=='/research/sonic-ritual'||key!=='lang'||value!=='en') ||
      !Object.hasOwn(distributionMedia,channel) || !placementKey.test(campaign) || !placementKey.test(post) ||
      campaign.length>60 || post.length>60) throw Error('Invalid distribution URL or UTM');
  for (const [key,value] of Object.entries({source:channel,medium:distributionMedia[channel],campaign,content:post})) {
    target.searchParams.set('utm_'+key,value);
  }
  return target.href;
}
