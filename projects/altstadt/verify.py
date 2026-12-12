import os,subprocess,yaml,tempfile,pathlib
with tempfile.TemporaryDirectory() as d:
 gh=pathlib.Path(d)/'gh'
 gh.write_text("""#!/bin/bash
case "$1" in
 api) echo 30468743;;
 repo) if [ "$2" = view ]; then exit 1; fi; echo "$3";;
esac
""")
 gh.chmod(0o700)
 env=dict(os.environ,PATH=d+':'+os.environ['PATH'],GIT_AUTHOR_NAME='Test',GIT_COMMITTER_NAME='Test',GIT_AUTHOR_EMAIL='test@example.com',GIT_COMMITTER_EMAIL='test@example.com')
 r=subprocess.check_output(['bash','bootstrap.sh'],env=env,text=True)
 assert 'LeoMaglanoc-Labs/agent-infra' in r and 'LeoMaglanoc-Labs/altstadt' in r
 code=yaml.safe_load(open('infra/.github/workflows/create.yml'))['jobs']['provision']['steps'][0]['run']
 for name in ['create xyz','create x-test-2','create x','create test.git','create Xyz','create ../../abc','create a;echo hi','create abcd\nabc','create abc-','create abc xyz','create '+'x'*51]:
  r=subprocess.run(['bash','-c',code],env=dict(env,REQUEST=name,GH_TOKEN='stub',GITHUB_STEP_SUMMARY=d+'/log'))
  assert (r.returncode==0)==(name in ['create xyz','create x-test-2']), name
 print('Bootstrap and validation passed with mock gh')
