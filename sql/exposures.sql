with exposures as (select distinct * from logs where duration>=10),
firsts as (select * from exposures qualify row_number() over(partition by uid order by hr)=1)
select arm,count(*) n,sum(watched) AS view_count,count(*) filter(where hide_at>=hr and hide_at<hr+24) hides
from firsts where hr+24<=192 group by arm order by arm;
