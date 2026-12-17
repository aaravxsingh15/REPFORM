// Curated exercise library. Format per line:
// id|Name|equipment|pattern|primary|secondary|flags|aliases
// equipment: bb db kb cb mc sm bw wbw as bd cd ez tb ot
// pattern:   sq hg lg hpu vpu hpl vpl iso car core card ply mob
// flags:     u = unilateral; tracking override: d (duration) dd (distance+duration) ld (load+distance) lt (load+duration) r (reps)
// muscles:   ch fd sd rd tri bi fa lat ub trp lb abs obl q ham gl add abd calf neck cardio fb
export const EXERCISE_TABLE = `
bb_bench|Bench Press|bb|hpu|ch|fd,tri||flat bench,barbell bench press
bb_incline_bench|Incline Bench Press|bb|hpu|ch|fd,tri||incline barbell press
bb_decline_bench|Decline Bench Press|bb|hpu|ch|tri,fd
bb_close_grip_bench|Close-Grip Bench Press|bb|hpu|tri,ch|fd|cgbp
bb_paused_bench|Paused Bench Press|bb|hpu|ch|fd,tri||competition bench
bb_floor_press|Floor Press|bb|hpu|ch,tri|fd
bb_spoto_press|Spoto Press|bb|hpu|ch|fd,tri
bb_pin_press|Pin Press|bb|hpu|ch,tri|fd
bb_larsen_press|Larsen Press|bb|hpu|ch|fd,tri
db_bench|Dumbbell Bench Press|db|hpu|ch|fd,tri||db bench
db_incline_bench|Incline Dumbbell Press|db|hpu|ch|fd,tri||incline db press
db_decline_bench|Decline Dumbbell Press|db|hpu|ch|tri
db_fly|Dumbbell Fly|db|iso|ch|fd||flye
db_incline_fly|Incline Dumbbell Fly|db|iso|ch|fd
db_squeeze_press|Dumbbell Squeeze Press|db|hpu|ch|tri||hex press
db_floor_press|Dumbbell Floor Press|db|hpu|ch,tri|fd
db_pullover|Dumbbell Pullover|db|iso|ch,lat|tri
cb_fly|Cable Fly|cb|iso|ch|fd||cable crossover
cb_low_high_fly|Low-to-High Cable Fly|cb|iso|ch|fd
cb_high_low_fly|High-to-Low Cable Fly|cb|iso|ch|fd
cb_press|Standing Cable Chest Press|cb|hpu|ch|fd,tri
mc_chest_press|Machine Chest Press|mc|hpu|ch|fd,tri
mc_incline_press|Incline Machine Press|mc|hpu|ch|fd,tri
mc_pec_deck|Pec Deck|mc|iso|ch|fd||machine fly,chest fly machine
sm_bench|Smith Machine Bench Press|sm|hpu|ch|fd,tri
sm_incline_bench|Smith Machine Incline Press|sm|hpu|ch|fd,tri
bw_pushup|Push-Up|bw|hpu|ch|tri,fd,abs||press up
bw_incline_pushup|Incline Push-Up|bw|hpu|ch|tri,fd
bw_decline_pushup|Decline Push-Up|bw|hpu|ch,fd|tri
bw_diamond_pushup|Diamond Push-Up|bw|hpu|tri,ch|fd
bw_archer_pushup|Archer Push-Up|bw|hpu|ch|tri,fd|u
bw_pseudo_planche_pushup|Pseudo Planche Push-Up|bw|hpu|ch,fd|tri,abs
bw_clap_pushup|Clap Push-Up|bw|ply|ch|tri,fd||plyo push-up
wbw_pushup|Weighted Push-Up|wbw|hpu|ch|tri,fd
bw_dip|Dip|bw|hpu|ch,tri|fd||parallel bar dip,chest dip
wbw_dip|Weighted Dip|wbw|hpu|ch,tri|fd
as_dip|Assisted Dip|as|hpu|ch,tri|fd||machine assisted dip
bw_ring_dip|Ring Dip|bw|hpu|ch,tri|fd
bw_bench_dip|Bench Dip|bw|hpu|tri|ch,fd
mc_dip|Seated Dip Machine|mc|hpu|tri,ch|fd
bd_pushup|Banded Push-Up|bd|hpu|ch|tri
bd_fly|Band Chest Fly|bd|iso|ch|fd
kb_floor_press|Kettlebell Floor Press|kb|hpu|ch,tri|fd|u
bb_ohp|Overhead Press|bb|vpu|fd|sd,tri,abs||military press,ohp,standing press,strict press
bb_push_press|Push Press|bb|vpu|fd|tri,q,sd
bb_seated_ohp|Seated Barbell Overhead Press|bb|vpu|fd|tri,sd
bb_z_press|Z Press|bb|vpu|fd|tri,abs
bb_landmine_press|Landmine Press|bb|vpu|fd|ch,tri|u
db_shoulder_press|Seated Dumbbell Shoulder Press|db|vpu|fd|sd,tri||db overhead press
db_standing_press|Standing Dumbbell Press|db|vpu|fd|sd,tri,abs
db_arnold_press|Arnold Press|db|vpu|fd|sd,tri
db_lateral_raise|Dumbbell Lateral Raise|db|iso|sd|trp||side raise,lat raise
db_front_raise|Dumbbell Front Raise|db|iso|fd|sd
db_rear_delt_fly|Bent-Over Rear Delt Fly|db|iso|rd|ub||reverse fly
db_incline_y_raise|Incline Y-Raise|db|iso|sd,rd|trp
cb_lateral_raise|Cable Lateral Raise|cb|iso|sd||u
cb_front_raise|Cable Front Raise|cb|iso|fd
cb_rear_delt_fly|Cable Reverse Fly|cb|iso|rd|ub
cb_face_pull|Face Pull|cb|hpl|rd|ub,trp
cb_y_raise|Cable Y-Raise|cb|iso|sd,rd|trp
cb_external_rotation|Cable External Rotation|cb|iso|rd|ub|u
mc_shoulder_press|Machine Shoulder Press|mc|vpu|fd|sd,tri
mc_lateral_raise|Machine Lateral Raise|mc|iso|sd
mc_reverse_pec_deck|Reverse Pec Deck|mc|iso|rd|ub||rear delt machine
sm_ohp|Smith Machine Overhead Press|sm|vpu|fd|sd,tri
kb_press|Kettlebell Overhead Press|kb|vpu|fd|tri,sd|u
bw_pike_pushup|Pike Push-Up|bw|vpu|fd|tri,sd
bw_handstand_pushup|Handstand Push-Up|bw|vpu|fd|tri,sd,trp||hspu
bw_handstand|Handstand Hold|bw|vpu|fd|trp,abs|d
bd_pull_apart|Band Pull-Apart|bd|iso|rd|ub
bd_lateral_raise|Band Lateral Raise|bd|iso|sd
bd_ohp|Band Overhead Press|bd|vpu|fd|tri
bd_external_rotation|Band External Rotation|bd|iso|rd||u
bb_upright_row|Upright Row|bb|iso|sd,trp|bi
cb_upright_row|Cable Upright Row|cb|iso|sd,trp|bi
bb_shrug|Barbell Shrug|bb|iso|trp|fa
db_shrug|Dumbbell Shrug|db|iso|trp|fa
tb_shrug|Trap Bar Shrug|tb|iso|trp|fa||hex bar shrug
sm_shrug|Smith Machine Shrug|sm|iso|trp
cb_shrug|Cable Shrug|cb|iso|trp
bb_deadlift|Deadlift|bb|hg|ham,gl,lb|ub,trp,fa,q||conventional deadlift
bb_sumo_deadlift|Sumo Deadlift|bb|hg|gl,ham,add|lb,q,trp
bb_rdl|Romanian Deadlift|bb|hg|ham,gl|lb||rdl
bb_stiff_leg_deadlift|Stiff-Leg Deadlift|bb|hg|ham|gl,lb||sldl
bb_rack_pull|Rack Pull|bb|hg|lb,trp,gl|ham,ub,fa||block pull
bb_deficit_deadlift|Deficit Deadlift|bb|hg|ham,gl,lb|q
bb_snatch_grip_deadlift|Snatch-Grip Deadlift|bb|hg|ub,ham,gl|trp,lb
bb_good_morning|Good Morning|bb|hg|ham,lb|gl
tb_deadlift|Trap Bar Deadlift|tb|hg|gl,q,ham|lb,trp||hex bar deadlift
sm_deadlift|Smith Machine Deadlift|sm|hg|ham,gl|lb
sm_sumo_deadlift|Smith Machine Sumo Deadlift|sm|hg|gl,add,ham|q
sm_rdl|Smith Machine Romanian Deadlift|sm|hg|ham,gl|lb
db_rdl|Dumbbell Romanian Deadlift|db|hg|ham,gl|lb||db rdl
db_single_leg_rdl|Single-Leg Dumbbell RDL|db|hg|ham,gl|lb|u
db_deadlift|Dumbbell Deadlift|db|hg|gl,ham|q,lb
kb_deadlift|Kettlebell Deadlift|kb|hg|gl,ham|lb
kb_sumo_deadlift|Kettlebell Sumo Deadlift|kb|hg|gl,add|ham
kb_swing|Kettlebell Swing|kb|hg|gl,ham|lb,abs||russian swing
kb_single_arm_swing|Single-Arm Kettlebell Swing|kb|hg|gl,ham|lb,obl|u
bw_back_extension|Back Extension|bw|hg|lb,gl|ham||hyperextension,45 degree back raise
wbw_back_extension|Weighted Back Extension|wbw|hg|lb,gl|ham
mc_reverse_hyper|Reverse Hyperextension|mc|hg|gl,lb|ham
bw_superman|Superman Hold|bw|core|lb|gl|d
bb_row|Barbell Row|bb|hpl|ub,lat|rd,bi,lb||bent-over row
bb_pendlay_row|Pendlay Row|bb|hpl|ub,lat|rd,bi
tbar_row|T-Bar Row|bb|hpl|ub,lat|rd,bi||landmine row
mc_tbar_row|Chest-Supported T-Bar Row|mc|hpl|ub,lat|rd,bi
bb_seal_row|Seal Row|bb|hpl|ub,lat|rd,bi
bb_meadows_row|Meadows Row|bb|hpl|lat,ub|rd,bi|u
db_row|One-Arm Dumbbell Row|db|hpl|lat,ub|rd,bi|u|db row,single arm row
db_chest_supported_row|Chest-Supported Dumbbell Row|db|hpl|ub|lat,rd,bi||incline db row
cb_seated_row|Seated Cable Row|cb|hpl|ub,lat|rd,bi||low row
cb_single_arm_row|Single-Arm Cable Row|cb|hpl|lat,ub|bi|u
cb_wide_row|Wide-Grip Cable Row|cb|hpl|ub,rd|lat,bi
mc_row|Machine Row|mc|hpl|ub,lat|rd,bi
mc_high_row|Machine High Row|mc|hpl|lat,ub|rd,bi
sm_row|Smith Machine Row|sm|hpl|ub,lat|rd,bi
bw_inverted_row|Inverted Row|bw|hpl|ub,lat|bi,rd||bodyweight row,australian pull-up
bw_ring_row|Ring Row|bw|hpl|ub,lat|bi
kb_row|Kettlebell Row|kb|hpl|lat,ub|bi|u
bd_row|Band Row|bd|hpl|ub|lat,bi
cb_lat_pulldown|Lat Pulldown|cb|vpl|lat|bi,ub,rd||pulldown
cb_close_grip_pulldown|Close-Grip Lat Pulldown|cb|vpl|lat|bi||v-bar pulldown
cb_single_arm_pulldown|Single-Arm Lat Pulldown|cb|vpl|lat|bi|u
cb_straight_arm_pulldown|Straight-Arm Pulldown|cb|iso|lat|tri||lat prayer
mc_pulldown|Machine Pulldown|mc|vpl|lat|bi
bw_pullup|Pull-Up|bw|vpl|lat|bi,ub,fa
wbw_pullup|Weighted Pull-Up|wbw|vpl|lat|bi,ub,fa
as_pullup|Assisted Pull-Up|as|vpl|lat|bi,ub||machine assisted pull-up
bw_chinup|Chin-Up|bw|vpl|lat,bi|ub
wbw_chinup|Weighted Chin-Up|wbw|vpl|lat,bi|ub
as_chinup|Assisted Chin-Up|as|vpl|lat,bi|ub
bw_neutral_pullup|Neutral-Grip Pull-Up|bw|vpl|lat|bi,ub
bw_negative_pullup|Negative Pull-Up|bw|vpl|lat|bi||eccentric pull-up
bw_scap_pullup|Scapular Pull-Up|bw|vpl|lat,trp|ub
bw_muscle_up|Muscle-Up|bw|vpl|lat,ch,tri|bi,fd
bw_tuck_front_lever|Tuck Front Lever|bw|vpl|lat,abs|ub|d
bw_front_lever|Front Lever Hold|bw|vpl|lat,abs|ub|d
bd_pulldown|Band Lat Pulldown|bd|vpl|lat|bi
bb_squat|Back Squat|bb|sq|q,gl|add,lb,ham||squat,high bar squat
bb_low_bar_squat|Low-Bar Squat|bb|sq|q,gl,ham|lb,add
bb_front_squat|Front Squat|bb|sq|q|gl,abs,ub
bb_zercher_squat|Zercher Squat|bb|sq|q,gl|ub,abs,bi
bb_paused_squat|Paused Squat|bb|sq|q,gl|add
bb_box_squat|Box Squat|bb|sq|gl,q,ham|add,lb
bb_safety_bar_squat|Safety Bar Squat|bb|sq|q,gl|ub,lb||ssb squat
bb_overhead_squat|Overhead Squat|bb|sq|q,gl|fd,ub,abs
bb_hip_thrust|Barbell Hip Thrust|bb|hg|gl|ham||hip thrust
bb_glute_bridge|Barbell Glute Bridge|bb|hg|gl|ham
bb_lunge|Barbell Walking Lunge|bb|lg|q,gl|add,ham|u
bb_reverse_lunge|Barbell Reverse Lunge|bb|lg|gl,q|ham|u
bb_split_squat|Barbell Split Squat|bb|lg|q,gl||u
mc_hack_squat|Hack Squat|mc|sq|q|gl
mc_leg_press|Leg Press|mc|sq|q,gl|add,ham
mc_single_leg_press|Single-Leg Leg Press|mc|sq|q,gl||u
mc_pendulum_squat|Pendulum Squat|mc|sq|q|gl
mc_belt_squat|Belt Squat|mc|sq|q,gl|add
mc_leg_extension|Leg Extension|mc|iso|q||quad extension
mc_lying_leg_curl|Lying Leg Curl|mc|iso|ham|calf
mc_seated_leg_curl|Seated Leg Curl|mc|iso|ham
mc_standing_leg_curl|Standing Leg Curl|mc|iso|ham||u
mc_hip_adduction|Hip Adduction Machine|mc|iso|add||inner thigh
mc_hip_abduction|Hip Abduction Machine|mc|iso|abd|gl||outer thigh
mc_glute_kickback|Glute Kickback Machine|mc|iso|gl|ham|u
mc_hip_thrust|Machine Hip Thrust|mc|hg|gl|ham
mc_standing_calf|Standing Calf Raise|mc|iso|calf
mc_seated_calf|Seated Calf Raise|mc|iso|calf
mc_leg_press_calf|Leg Press Calf Raise|mc|iso|calf
sm_squat|Smith Machine Squat|sm|sq|q,gl|add
sm_split_squat|Smith Machine Split Squat|sm|lg|q,gl||u
sm_hip_thrust|Smith Machine Hip Thrust|sm|hg|gl|ham
sm_calf_raise|Smith Machine Calf Raise|sm|iso|calf
db_goblet_squat|Goblet Squat|db|sq|q,gl|abs,add
kb_goblet_squat|Kettlebell Goblet Squat|kb|sq|q,gl|abs
kb_front_squat|Double Kettlebell Front Squat|kb|sq|q,gl|abs
db_sumo_squat|Dumbbell Sumo Squat|db|sq|q,add,gl
db_bulgarian|Dumbbell Bulgarian Split Squat|db|lg|q,gl|add|u|rear foot elevated split squat,rfess
db_lunge|Dumbbell Walking Lunge|db|lg|q,gl|add|u
db_reverse_lunge|Dumbbell Reverse Lunge|db|lg|gl,q|ham|u
db_lateral_lunge|Dumbbell Lateral Lunge|db|lg|add,q,gl||u|side lunge
db_split_squat|Dumbbell Split Squat|db|lg|q,gl||u
db_step_up|Dumbbell Step-Up|db|lg|q,gl|ham|u
db_calf_raise|Single-Leg Dumbbell Calf Raise|db|iso|calf||u
db_leg_curl|Dumbbell Leg Curl|db|iso|ham
cb_pull_through|Cable Pull-Through|cb|hg|gl,ham|lb
cb_kickback|Cable Glute Kickback|cb|iso|gl|ham|u
cb_hip_abduction|Cable Hip Abduction|cb|iso|abd|gl|u
cb_hip_adduction|Cable Hip Adduction|cb|iso|add||u
bw_squat|Bodyweight Squat|bw|sq|q,gl||air squat
bw_pistol_squat|Pistol Squat|bw|sq|q,gl|abs|u
bw_shrimp_squat|Shrimp Squat|bw|sq|q,gl||u
bw_sissy_squat|Sissy Squat|bw|sq|q
bw_lunge|Walking Lunge|bw|lg|q,gl||u
bw_split_squat|Bodyweight Bulgarian Split Squat|bw|lg|q,gl||u
bw_cossack_squat|Cossack Squat|bw|lg|add,q,gl||u
bw_glute_bridge|Glute Bridge|bw|hg|gl|ham
bw_single_leg_glute_bridge|Single-Leg Glute Bridge|bw|hg|gl|ham|u
bw_nordic_curl|Nordic Hamstring Curl|bw|iso|ham||nordic curl
bw_reverse_nordic|Reverse Nordic|bw|iso|q
bw_calf_raise|Bodyweight Calf Raise|bw|iso|calf
bw_tibialis_raise|Tibialis Raise|bw|iso|calf
bw_jump_squat|Jump Squat|bw|ply|q,gl|calf
bw_box_jump|Box Jump|bw|ply|q,gl|calf
bw_wall_sit|Wall Sit|bw|sq|q|gl|d
bd_squat|Banded Squat|bd|sq|q,gl
bd_lateral_walk|Banded Lateral Walk|bd|iso|abd|gl||monster walk
bd_good_morning|Band Good Morning|bd|hg|ham,lb|gl
bb_curl|Barbell Curl|bb|iso|bi|fa
ez_curl|EZ-Bar Curl|ez|iso|bi|fa
ez_preacher_curl|EZ-Bar Preacher Curl|ez|iso|bi
db_curl|Dumbbell Curl|db|iso|bi|fa||bicep curl
db_hammer_curl|Hammer Curl|db|iso|bi,fa
db_incline_curl|Incline Dumbbell Curl|db|iso|bi
db_concentration_curl|Concentration Curl|db|iso|bi||u
db_preacher_curl|Dumbbell Preacher Curl|db|iso|bi||u
db_spider_curl|Spider Curl|db|iso|bi
db_zottman_curl|Zottman Curl|db|iso|bi,fa
cb_curl|Cable Curl|cb|iso|bi|fa
cb_bayesian_curl|Bayesian Cable Curl|cb|iso|bi||u
cb_rope_hammer_curl|Cable Rope Hammer Curl|cb|iso|bi,fa
mc_preacher_curl|Machine Preacher Curl|mc|iso|bi
bb_reverse_curl|Reverse Curl|bb|iso|fa,bi
bd_curl|Band Curl|bd|iso|bi
ez_skullcrusher|EZ-Bar Skull Crusher|ez|iso|tri||lying triceps extension
db_skullcrusher|Dumbbell Skull Crusher|db|iso|tri
db_overhead_ext|Overhead Dumbbell Triceps Extension|db|iso|tri
db_kickback|Dumbbell Triceps Kickback|db|iso|tri||u
db_tate_press|Tate Press|db|iso|tri
cb_pushdown|Triceps Pushdown|cb|iso|tri||cable pushdown,bar pushdown
cb_rope_pushdown|Rope Pushdown|cb|iso|tri
cb_overhead_ext|Overhead Cable Triceps Extension|cb|iso|tri
cb_single_arm_pushdown|Single-Arm Cable Pushdown|cb|iso|tri||u
cb_cross_body_ext|Cable Cross-Body Triceps Extension|cb|iso|tri||u
cb_triceps_kickback|Cable Triceps Kickback|cb|iso|tri||u
mc_triceps_ext|Machine Triceps Extension|mc|iso|tri
bw_triceps_ext|Bodyweight Triceps Extension|bw|iso|tri
bd_pushdown|Band Triceps Pushdown|bd|iso|tri
bb_jm_press|JM Press|bb|hpu|tri|ch
bb_wrist_curl|Barbell Wrist Curl|bb|iso|fa
db_wrist_curl|Dumbbell Wrist Curl|db|iso|fa
db_reverse_wrist_curl|Reverse Wrist Curl|db|iso|fa
bw_dead_hang|Dead Hang|bw|iso|fa|lat|d
ot_plate_pinch|Plate Pinch Hold|ot|car|fa||lt
bw_plank|Plank|bw|core|abs|obl|d|front plank
bw_side_plank|Side Plank|bw|core|obl|abs|u,d
bw_copenhagen|Copenhagen Plank|bw|core|add|obl|u,d
wbw_plank|Weighted Plank|wbw|core|abs||lt
bw_crunch|Crunch|bw|core|abs
bw_sit_up|Sit-Up|bw|core|abs
wbw_decline_situp|Weighted Decline Sit-Up|wbw|core|abs
bw_hanging_leg_raise|Hanging Leg Raise|bw|core|abs|obl,fa
bw_hanging_knee_raise|Hanging Knee Raise|bw|core|abs
bw_lying_leg_raise|Lying Leg Raise|bw|core|abs
bw_toes_to_bar|Toes-to-Bar|bw|core|abs|lat,fa|ttb
bw_dead_bug|Dead Bug|bw|core|abs
bw_bird_dog|Bird Dog|bw|core|lb,abs|gl
bw_hollow_hold|Hollow Body Hold|bw|core|abs||d
bw_l_sit|L-Sit|bw|core|abs|tri|d
bw_dragon_flag|Dragon Flag|bw|core|abs
bw_v_up|V-Up|bw|core|abs
bw_mountain_climber|Mountain Climber|bw|core|abs|cardio
bw_russian_twist|Russian Twist|bw|core|obl|abs
bw_bicycle_crunch|Bicycle Crunch|bw|core|abs,obl
ot_ab_wheel|Ab Wheel Rollout|ot|core|abs|lat|r|ab roller
cb_crunch|Cable Crunch|cb|core|abs||kneeling cable crunch
cb_woodchop|Cable Woodchop|cb|core|obl|abs|u
cb_pallof|Pallof Press|cb|core|obl|abs|u
bd_pallof|Band Pallof Press|bd|core|obl|abs|u
mc_crunch|Machine Crunch|mc|core|abs
db_side_bend|Dumbbell Side Bend|db|core|obl||u
kb_turkish_getup|Turkish Get-Up|kb|core|abs,fd|gl,obl|u|tgu
kb_windmill|Kettlebell Windmill|kb|core|obl|fd,ham|u
bb_landmine_rotation|Landmine Rotation|bb|core|obl|abs
db_farmer_carry|Farmer's Carry|db|car|fa,trp|abs,ub|ld|farmer walk,farmers walk
tb_farmer_carry|Trap Bar Carry|tb|car|fa,trp|abs,q|ld
kb_farmer_carry|Kettlebell Farmer's Carry|kb|car|fa,trp|abs|ld
db_suitcase_carry|Suitcase Carry|db|car|obl,fa|trp|u,ld
db_overhead_carry|Overhead Carry|db|car|fd,abs|trp|ld|waiter walk
ot_sled_push|Sled Push|ot|car|q,gl|calf,cardio|ld|prowler push
ot_sled_drag|Sled Drag|ot|car|ham,gl|q|ld
bb_power_clean|Power Clean|bb|hg|gl,ham,trp|q,ub
bb_hang_power_clean|Hang Power Clean|bb|hg|trp,gl,ham|ub,q
bb_power_snatch|Power Snatch|bb|hg|gl,ham,trp|sd,ub
bb_thruster|Barbell Thruster|bb|sq|q,fd|gl,tri
db_thruster|Dumbbell Thruster|db|sq|q,fd|gl
kb_clean|Kettlebell Clean|kb|hg|gl,ham|trp,fa|u
kb_snatch|Kettlebell Snatch|kb|hg|gl,ham,sd|trp|u
db_snatch|Dumbbell Snatch|db|hg|gl,ham,sd|trp|u
bw_burpee|Burpee|bw|ply|q,ch|cardio,abs
bw_jumping_jack|Jumping Jacks|bw|card|cardio|calf|d
ot_jump_rope|Jump Rope|ot|card|cardio,calf||d|skipping
ot_battle_rope|Battle Ropes|ot|card|cardio,fd|abs|d
ot_med_ball_slam|Medicine Ball Slam|ot|ply|abs,lat|fd,cardio|r|ball slam
ot_wall_ball|Wall Ball|ot|sq|q,fd|gl,cardio|r
bw_tuck_planche|Tuck Planche|bw|hpu|fd,ch|abs|d
cd_treadmill_run|Treadmill Run|cd|card|cardio|q,calf||running
cd_treadmill_walk|Incline Treadmill Walk|cd|card|cardio|gl,calf
cd_run|Outdoor Run|cd|card|cardio|q,calf||jog
cd_walk|Walking|cd|card|cardio
cd_cycling|Stationary Bike|cd|card|cardio|q||spin bike,exercise bike
cd_cycling_outdoor|Outdoor Cycling|cd|card|cardio|q||biking
cd_rower|Rowing Machine|cd|card|cardio|ub,lat,q||erg,rower
cd_elliptical|Elliptical|cd|card|cardio|q
cd_stairmaster|Stair Climber|cd|card|cardio|gl,q|d|stairmaster
cd_assault_bike|Air Bike|cd|card|cardio|q,fd||assault bike,fan bike
cd_ski_erg|Ski Erg|cd|card|cardio|lat,tri
cd_swim|Swimming|cd|card|cardio|lat,fd
`;
